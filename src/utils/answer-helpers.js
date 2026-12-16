import { VITE_PRESETS, PRESET_FEATURES } from '#src/constants/vite-features.js';

const merge = (defaults, selected = []) => [...new Set([...defaults, ...selected])];

export function applyPresetFeatures(answers, presetName) {
  const preset = PRESET_FEATURES[presetName];

  return {
    ...answers,
    routing: merge(preset.routing, answers.routing),
    stateMgmt: answers.stateMgmt || preset.stateMgmt,
    forms: merge(preset.forms, answers.forms),
    animations: merge(preset.animations, answers.animations),
    utilities: merge(preset.utilities, answers.utilities)
  };
}

export function presetToSetupType(presetName) {
  return presetName === VITE_PRESETS.CUSTOM ? 'customize' : 'default';
}
