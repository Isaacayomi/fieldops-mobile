const { withAndroidStyles } = require('expo/config-plugins');

// Register before expo-splash-screen: style mods unwind in reverse order,
// so this override runs after Expo generates its splash theme.
module.exports = function withTransparentSplashIcon(config) {
  return withAndroidStyles(config, (config) => {
    const theme = config.modResults.resources.style?.find(
      (style) => style.$.name === 'Theme.App.SplashScreen',
    );
    if (!theme) throw new Error('FieldOps splash theme is missing.');
    const names = [
      'windowSplashScreenIconBackgroundColor',
      'android:windowSplashScreenIconBackgroundColor',
    ];
    theme.item = (theme.item ?? []).filter(
      (item) => !names.includes(item.$.name),
    );
    theme.item.push(
      ...names.map((name) => ({
        $: { name },
        _: '@android:color/transparent',
      })),
    );
    return config;
  });
};
