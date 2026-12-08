/**
 * Extends app.json. google-services.json is gitignored, so a cloud (EAS) build receives it through a
 * file environment variable named GOOGLE_SERVICES_JSON; local builds keep using the file in the repo
 * root.
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? config.android.googleServicesFile,
  },
});
