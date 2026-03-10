module.exports = async (data) => {
  if (data?.startedServer && data.pid) {
    try {
      process.kill(data.pid);
      console.log('[teardown] Stopped Flight Booking API');
    } catch (err) {
      console.warn(`[teardown] Failed to stop API process ${data.pid}:`, err.message);
    }
  } else {
    console.log('[teardown] No API process to stop');
  }
};
