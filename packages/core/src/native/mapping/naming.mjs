const pascal = (value) => String(value).replace(/(^|-)([a-z0-9])/g, (_, __, character) => character.toUpperCase());

const camel = (value) => pascal(value).replace(/^[A-Z]/, character => character.toLowerCase());

const ratioIdentifier = (value) => {
  const match = /^(\d+):(\d+)$/.exec(String(value));
  return match ? `ratio-${match[1]}x${match[2]}` : null;
};

export function swiftEnumCase(value) {
  return camel(ratioIdentifier(value) ?? value);
}

export function kotlinEnumCase(value) {
  return pascal(ratioIdentifier(value) ?? value);
}

export function swiftProp(name) {
  if (name === 'disabled') return { environment: 'disabled', inverted: false };
  if (name === 'onPress') return 'action';
  return name;
}

export function kotlinProp(name) {
  if (name === 'disabled') return { parameter: 'enabled', inverted: true };
  if (name === 'onPress') return 'onClick';
  return name;
}

export function publicType(name) {
  return `Werewolf${pascal(name)}`;
}

export function tokenReference(name, { platform = 'swift', type } = {}) {
  const base = name.replace(/-([a-z0-9])/g, (_, character) => character.toUpperCase());
  const member = type === 'duration' && platform === 'kotlin' ? `${base}Ms` : base;
  return `t.${member}`;
}

export function tokenName(reference, { platform = 'swift', type } = {}) {
  let body = reference.startsWith('t.') ? reference.slice(2) : reference;
  if (type === 'duration' && platform === 'kotlin' && body.endsWith('Ms')) body = body.slice(0, -2);
  return body.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`).replace(/([a-z])(\d+)/g, '$1-$2');
}

export const nativeObjectTypes = {
  leadingActions: { swift: '[WerewolfListAction]', kotlin: 'List<WerewolfListAction>' },
  trailingActions: { swift: '[WerewolfListAction]', kotlin: 'List<WerewolfListAction>' },
  sections: { swift: '[WerewolfMenuSection]', kotlin: 'List<WerewolfMenuSection>' },
};

export function nativeObjectType(name, platform) {
  return Object.hasOwn(nativeObjectTypes, name) ? nativeObjectTypes[name][platform] : undefined;
}

// Prop types the schema cannot express, per component: an object prop is a value type the runtime owns, a function
// prop has a signature. A prop of another component with the same name is never matched.
export const nativeComponentTypes = {
  calendar: {
    value: { swift: 'WerewolfDatePickerValue?', kotlin: 'WerewolfDatePickerValue?' },
    defaultValue: { swift: 'WerewolfDatePickerValue?', kotlin: 'WerewolfDatePickerValue?' },
    onValueChange: { swift: '(WerewolfDatePickerValue?) -> Void', kotlin: '(WerewolfDatePickerValue?) -> Unit' },
    weekStartsOn: { swift: 'Int?', kotlin: 'Int?' },
  },
  chart: {
    data: { swift: 'WerewolfChartData', kotlin: 'WerewolfChartData' },
    series: { swift: '[WerewolfChartSeries]', kotlin: 'List<WerewolfChartSeries>' },
    labels: { swift: 'WerewolfChartLabels', kotlin: 'WerewolfChartLabels' },
    formatValue: { swift: '(Double, String) -> String', kotlin: '(Double, String) -> String' },
    formatX: { swift: '(Double) -> String', kotlin: '(Double) -> String' },
    domain: { swift: 'WerewolfChartSpan?', kotlin: 'WerewolfChartSpan?' },
    hiddenSeries: { swift: '[String]?', kotlin: 'List<String>?' },
    defaultHiddenSeries: { swift: '[String]', kotlin: 'List<String>' },
    onHiddenSeriesChange: { swift: '([String]) -> Void', kotlin: '(List<String>) -> Unit' },
  },
};

export function nativePropType(component, name, platform) {
  return nativeComponentTypes[component]?.[name]?.[platform];
}
