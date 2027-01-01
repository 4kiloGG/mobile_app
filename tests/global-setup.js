// The app is used in Ethiopia, so dates are tested in its time zone on every machine.
module.exports = async () => {
  process.env.TZ = 'Africa/Addis_Ababa';
};
