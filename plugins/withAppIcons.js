const fs = require('fs');
const path = require('path');
const {
  AndroidConfig, IOSConfig, withAndroidManifest, withDangerousMod, withXcodeProject,
} = require('expo/config-plugins');
const { generateImageAsync } = require('@expo/image-utils');

/**
 * The app icons people can choose in Settings, besides the default one. The names are used in
 * modules/photo-engine and src/lib/appIcon.ts as well.
 */
const IOS = ['midnight', 'sunset'];
const ANDROID = ['sunset'];
const FOLDER = 'assets/app-icons';
/** An adaptive icon layer is 108 dp. */
const SIZES = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

function withIos(config) {
  config = withDangerousMod(config, ['ios', async (cfg) => {
    const { projectRoot, platformProjectRoot, projectName } = cfg.modRequest;
    for (const name of IOS) {
      await fs.promises.cp(
        path.join(projectRoot, FOLDER, `${name}.icon`), path.join(platformProjectRoot, projectName, `${name}.icon`), { recursive: true },
      );
    }
    return cfg;
  }]);
  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const { projectName } = cfg.modRequest;
    for (const name of IOS) {
      IOSConfig.XcodeUtils.addResourceFileToGroup({
        filepath: `${projectName}/${name}.icon`, groupName: projectName, project, isBuildFile: true, verbose: true,
      });
    }
    const [, target] = IOSConfig.Target.findNativeTargetByName(project, projectName);
    for (const [, built] of IOSConfig.XcodeUtils.getBuildConfigurationsForListId(project, target.buildConfigurationList)) {
      built.buildSettings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = `"${IOS.join(' ')}"`;
    }
    return cfg;
  });
}

const adaptive = (name) => `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_${name}_background"/>
    <foreground android:drawable="@mipmap/ic_${name}_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;

/** One launcher entry for each icon; the app switches between them. */
function alias(name, icon, enabled) {
  return {
    $: {
      'android:name': `.Icon_${name}`, 'android:targetActivity': '.MainActivity', 'android:enabled': String(enabled),
      'android:exported': 'true', 'android:icon': `@mipmap/${icon}`, 'android:roundIcon': `@mipmap/${icon}`,
    },
    'intent-filter': [{
      action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
      category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
    }],
  };
}

function withAndroid(config) {
  config = withDangerousMod(config, ['android', async (cfg) => {
    const { projectRoot, platformProjectRoot } = cfg.modRequest;
    const res = path.join(platformProjectRoot, 'app/src/main/res');
    for (const name of ANDROID) {
      for (const layer of ['background', 'foreground']) {
        for (const [density, size] of Object.entries(SIZES)) {
          const { source } = await generateImageAsync({ projectRoot, cacheType: `app-icon-${name}-${layer}-${density}` }, {
            src: path.join(FOLDER, 'android', `${name}-${layer}.png`), width: size, height: size, resizeMode: 'cover', backgroundColor: 'transparent',
          });
          await fs.promises.mkdir(path.join(res, `mipmap-${density}`), { recursive: true });
          await fs.promises.writeFile(path.join(res, `mipmap-${density}`, `ic_${name}_${layer}.png`), source);
        }
      }
      await fs.promises.mkdir(path.join(res, 'mipmap-anydpi-v26'), { recursive: true });
      await fs.promises.writeFile(path.join(res, 'mipmap-anydpi-v26', `ic_${name}.xml`), adaptive(name));
    }
    return cfg;
  }]);
  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    const main = AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults);
    // The entries below take over from the activity, or the app would show up twice.
    main['intent-filter'] = main['intent-filter'].filter(
      (f) => !f.category?.some((c) => c.$['android:name'] === 'android.intent.category.LAUNCHER'),
    );
    app['activity-alias'] = [
      ...(app['activity-alias'] ?? []).filter((a) => !a.$['android:name'].startsWith('.Icon_')),
      alias('default', 'ic_launcher', true),
      ...ANDROID.map((name) => alias(name, `ic_${name}`, false)),
    ];
    return cfg;
  });
}

module.exports = (config) => withAndroid(withIos(config));
