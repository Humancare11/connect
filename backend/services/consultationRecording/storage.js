// S3 access for consultation recordings. Every object is private and encrypted at rest (SSE-S3, the same as visit
// notes and medical reports). Nothing here is ever public: playback is a 5 minute signed link for an admin.
const {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { s3Client, getBucketName } = require("../../config/s3");
const { readConfig, PART_BYTES } = require("./config");

const PLAYBACK_LINK_SECONDS = 5 * 60;

function segmentPrefix(kind, refId, no) {
  return `${readConfig().prefix}/${kind}/${refId}/seg-${no}`;
}

function chunkKey(kind, refId, no, seq) {
  return `${segmentPrefix(kind, refId, no)}/chunk-${String(seq).padStart(6, "0")}`;
}

function finalKey(kind, refId, no, ext) {
  return `${readConfig().prefix}/${kind}/${refId}/part-${no}.${ext}`;
}

function recordingPrefix(kind, refId) {
  return `${readConfig().prefix}/${kind}/${refId}/`;
}

async function putChunk(key, body) {
  await s3Client.send(
    new PutObjectCommand({
      Bucket: getBucketName(),
      Key: key,
      Body: body,
      ContentType: "application/octet-stream",
      ServerSideEncryption: "AES256",
    }),
  );
}

async function readObject(key) {
  const res = await s3Client.send(new GetObjectCommand({ Bucket: getBucketName(), Key: key }));
  const bytes = await res.Body.transformToByteArray();
  return Buffer.from(bytes);
}

async function deleteKeys(keys) {
  const list = keys.filter(Boolean);
  for (let i = 0; i < list.length; i += 1000) {
    const batch = list.slice(i, i + 1000);
    await s3Client.send(
      new DeleteObjectsCommand({
        Bucket: getBucketName(),
        Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
      }),
    );
  }
}

async function listKeys(prefix) {
  const keys = [];
  let token;
  do {
    const res = await s3Client.send(
      new ListObjectsV2Command({ Bucket: getBucketName(), Prefix: prefix, ContinuationToken: token }),
    );
    for (const item of res.Contents || []) keys.push(item.Key);
    token = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (token);
  return keys;
}

// Joins the stored pieces, in order, into one file at `targetKey`. MediaRecorder output is one continuous stream,
// so the pieces laid end to end are exactly the file the browser would have saved. Returns the file's size, or 0
// when there was nothing to join (no multipart upload is left behind then).
async function joinChunks(chunkKeys, targetKey, mimeType) {
  if (!chunkKeys.length) return 0;
  const bucket = getBucketName();
  const created = await s3Client.send(
    new CreateMultipartUploadCommand({
      Bucket: bucket,
      Key: targetKey,
      ContentType: mimeType,
      ServerSideEncryption: "AES256",
    }),
  );
  const uploadId = created.UploadId;
  const parts = [];
  let pending = [];
  let pendingBytes = 0;
  let total = 0;

  const flush = async () => {
    if (!pendingBytes) return;
    const body = Buffer.concat(pending, pendingBytes);
    const partNumber = parts.length + 1;
    const res = await s3Client.send(
      new UploadPartCommand({ Bucket: bucket, Key: targetKey, UploadId: uploadId, PartNumber: partNumber, Body: body }),
    );
    parts.push({ ETag: res.ETag, PartNumber: partNumber });
    pending = [];
    pendingBytes = 0;
  };

  try {
    for (const key of chunkKeys) {
      const data = await readObject(key);
      pending.push(data);
      pendingBytes += data.length;
      total += data.length;
      if (pendingBytes >= PART_BYTES) await flush();
    }
    await flush();
    await s3Client.send(
      new CompleteMultipartUploadCommand({
        Bucket: bucket,
        Key: targetKey,
        UploadId: uploadId,
        MultipartUpload: { Parts: parts },
      }),
    );
    return total;
  } catch (err) {
    await s3Client
      .send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: targetKey, UploadId: uploadId }))
      .catch(() => {});
    throw err;
  }
}

async function playbackUrl(key, { mimeType, download = false, fileName = "" } = {}) {
  const name = String(fileName || key.split("/").pop()).replace(/[^A-Za-z0-9._-]+/g, "-").slice(-120) || "recording";
  const command = new GetObjectCommand({
    Bucket: getBucketName(),
    Key: key,
    ResponseContentType: mimeType || "application/octet-stream",
    ResponseContentDisposition: `${download ? "attachment" : "inline"}; filename="${name}"`,
  });
  const url = await getSignedUrl(s3Client, command, { expiresIn: PLAYBACK_LINK_SECONDS });
  return { url, expiresIn: PLAYBACK_LINK_SECONDS };
}

module.exports = {
  segmentPrefix,
  chunkKey,
  finalKey,
  recordingPrefix,
  putChunk,
  deleteKeys,
  listKeys,
  joinChunks,
  playbackUrl,
  PLAYBACK_LINK_SECONDS,
};
