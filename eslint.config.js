import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

const flatRec = firebaseRulesPlugin.configs['flat/recommended'];

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*'],
  },
  ...(Array.isArray(flatRec) ? flatRec : [flatRec]),
];
