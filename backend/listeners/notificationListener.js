const parcelEvents = require('../events/parcelEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | Sending SMS for ${trackingId} (${destinationCity}) to ${customerEmail}`
    );
    await delay(2000);
    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | SMS delivered for ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error | ${new Date().toISOString()} | ${err.message}`);
  }
});

parcelEvents.on('password-reset-otp', ({ email, otp }) => {
  try {
    console.log(
      `[OTP] dispatched | ${new Date().toISOString()} | Reset OTP for ${email}: ${otp}`
    );
  } catch (err) {
    console.error(`[OTP] error | ${new Date().toISOString()} | ${err.message}`);
  }
});
