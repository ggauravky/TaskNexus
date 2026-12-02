export function createDashboardRequest() {
  let pending;

  function cancel() {
    pending?.abort();
    pending = undefined;
  }

  async function run(load, onSuccess, onError) {
    cancel();
    const controller = new AbortController();
    pending = controller;
    try {
      const data = await load(controller.signal);
      if (controller.signal.aborted) return null;
      onSuccess(data);
      return true;
    } catch (error) {
      if (controller.signal.aborted) return null;
      onError(error);
      return false;
    } finally {
      if (pending === controller) pending = undefined;
    }
  }

  return { cancel, run };
}
