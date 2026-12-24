// Stand-in for @livechat/widget-react in tests/trackerPrivatePages.test.mjs: marks where the Text widget would load.
export function TextWidget({ organizationId }) {
  return <div data-test-text-widget={organizationId} />;
}
