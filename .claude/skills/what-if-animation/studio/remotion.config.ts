import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
if (process.env.CHROME) Config.setBrowserExecutable(process.env.CHROME);
Config.setChromiumOpenGlRenderer('swangle');
Config.setOverwriteOutput(true);
Config.setEntryPoint('src/index.ts');
