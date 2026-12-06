// The harbor theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in harbor.settings.json and the generated harbor.settings.ts;
// change them with `astryx experimental theme editor set harbor ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {harborSettings} from './harbor.settings';

export const harborTheme = defineTheme({
  extends: harborSettings,
  name: 'harbor',
});
