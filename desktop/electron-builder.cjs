const config = structuredClone(require('./package.json').build);
const hasCertificate = !!process.env.CSC_LINK;
config.win.signExecutable = hasCertificate;
if (!hasCertificate) config.win.signAndEditExecutable = false;
config.forceCodeSigning = hasCertificate;
module.exports = config;
