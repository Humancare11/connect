// Centralized step validation and navigation for the v2 doctor enrollment wizard.
// All forward navigation (Continue button, top step indicator, sidebar step list)
// goes through executeStepNavigation() so no step can be skipped with invalid data.
import { STEP_NAMES, formatErrors, stepErrors } from "./formModel.js";

export const STATUS_STEP = 6;

export function validateStep(stepNumber, form, record, extraErrors = {}) {
  const name = STEP_NAMES[stepNumber - 1];
  if (!name) {
    return { valid: true, name: null, errors: {}, hasMissing: false };
  }
  const errors = { ...stepErrors(name, form, record), ...extraErrors };
  const formatOnly = formatErrors(name, form, record);
  const hasMissing = Object.keys(errors).some((key) => !formatOnly[key]);
  return {
    valid: Object.keys(errors).length === 0,
    name,
    errors,
    hasMissing,
  };
}

export function validationNoticeText(hasMissing) {
  return hasMissing ? "Please complete the required fields." : "Please correct the highlighted fields.";
}

export function canReachStep(targetStep, currentStep, form, record, getExtraErrors = () => ({})) {
  if (targetStep <= currentStep) {
    return { eligible: true, blockingStep: null, validation: null };
  }
  const lastToCheck = Math.min(targetStep - 1, STEP_NAMES.length);
  for (let s = 1; s <= lastToCheck; s += 1) {
    const validation = validateStep(s, form, record, getExtraErrors(s));
    if (!validation.valid) {
      return { eligible: false, blockingStep: s, validation };
    }
  }
  return { eligible: true, blockingStep: null, validation: null };
}

export async function executeStepNavigation({
  currentStep,
  targetStep,
  getForm,
  getRecord,
  getExtraErrors = () => ({}),
  saveStep,
  goStep,
  setErrors,
  setNotice,
}) {
  if (targetStep === currentStep) return false;

  // Backward navigation is always allowed without validating future or current steps.
  if (targetStep < currentStep) {
    goStep(targetStep);
    return true;
  }

  // Forward navigation: validate & save the current step first.
  const currentValidation = validateStep(currentStep, getForm(), getRecord(), getExtraErrors(currentStep));
  if (!currentValidation.valid) {
    setErrors(currentValidation.errors);
    setNotice({ ok: false, text: validationNoticeText(currentValidation.hasMissing) });
    return false;
  }

  if (currentValidation.name) {
    const saved = await saveStep(currentValidation.name);
    if (!saved) return false;
  }

  // If jumping ahead multiple steps, ensure every intermediate step is also valid.
  const lastToCheck = Math.min(targetStep - 1, STEP_NAMES.length);
  for (let s = currentStep + 1; s <= lastToCheck; s += 1) {
    const interValidation = validateStep(s, getForm(), getRecord(), getExtraErrors(s));
    if (!interValidation.valid) {
      goStep(s);
      setErrors(interValidation.errors);
      setNotice({ ok: false, text: validationNoticeText(interValidation.hasMissing) });
      return false;
    }
  }

  goStep(targetStep);
  return true;
}
