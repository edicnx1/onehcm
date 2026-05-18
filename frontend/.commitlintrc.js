module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat', // Nouvelle fonctionnalité
        'fix', // Correction de bug
        'docs', // Documentation
        'style', // Style (formatting, espaces, etc.)
        'refactor', // Refactoring (pas de changement fonctionnel)
        'perf', // Amélioration performance
        'test', // Tests
        'chore', // Tâches de maintenance
        'revert', // Revert d'un commit
        'dch', // Spécifique domaine DCH
        'paie', // Spécifique domaine PAIE
        'employee', // Spécifique domaine Employee
      ],
    ],
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],
    'scope-enum': [
      2,
      'always',
      [
        'dch',
        'paie',
        'employee',
        'shared',
        'auth',
        'ui',
        'api',
        'config',
        'deploy',
      ],
    ],
    'subject-case': [0],
    'subject-empty': [2, 'never'],
    'subject-max-length': [2, 'always', 100],
    'body-max-line-length': [2, 'always', 100],
    'footer-max-line-length': [2, 'always', 100],
  },
  parserPreset: {
    parserOpts: {
      issuePrefixes: ['#', 'Closes', 'Fixes', 'Resolves'],
    },
  },
};
