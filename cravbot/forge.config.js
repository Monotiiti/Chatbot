const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');
const path = require('path');

module.exports = {
  packagerConfig: {
    asar: true,
    icon: './assets/logo_alcaldia_neiva.png',
    extraResource: [
      './dist'
    ],
    extraResources: [
      {
        from: 'excel',
        to: 'excel'
      }
    ],
    ignore: [
      /^\/src\/renderer\/(?!.*\.(css|png|jpg|jpeg|gif|svg|ico)).*$/,
      /^\/\.git/,
      /^\/coverage/,
      /^\/\.nyc_output/,
      /^\/test/,
      /^\/tests/,
      /^\/spec/,
      /^\/\.vscode/,
      /^\/\.idea/,
      /webpack\.config\.js$/,
      /babel\.config\.js$/,
      /jest\.config\.js$/,
      /\.test\.js$/,
      /\.spec\.js$/
    ]
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {},
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
    },
    {
      name: '@electron-forge/maker-deb',
      config: {},
    },
    {
      name: '@electron-forge/maker-rpm',
      config: {},
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {
        unpackDirs: ['mysql2']
      },
    },
    // Fuses are used to enable/disable various Electron functionality
    // at package time, before code signing the application
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};
