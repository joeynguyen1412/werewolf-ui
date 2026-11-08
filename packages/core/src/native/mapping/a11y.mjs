export const ariaRoles = {
  button: { ios: { trait: 'isButton' }, android: { role: 'Button' } },
  switch: {
    ios: { trait: 'isToggle', control: 'Toggle' },
    android: { role: 'Switch', modifier: 'toggleable' },
  },
  textbox: { ios: { semantics: 'textField' }, android: { semantics: 'textField' } },
  generic: { ios: { role: null }, android: { role: null } },
  img: { ios: { trait: 'isImage' }, android: { role: 'Image' } },
};
