import { defineConfig } from 'orval';

const BASE_URL = 'https://seeg-backend.onrender.com';

const makeOutput = (module: string) =>
  ({
    mode: 'tags-split',
    target: `src/domains/shared/api/generated/${module}/{{tag}}.ts`,
    schemas: `src/domains/shared/api/generated/${module}/model`,
    client: 'axios',
  }) as const;

const hook = { afterAllFilesWrite: 'prettier --write' };

export default defineConfig({
  auth: {
    input: `${BASE_URL}/swagger/auth/swagger.json`,
    output: makeOutput('auth'),
    hooks: hook,
  },
  system: {
    input: `${BASE_URL}/swagger/system/swagger.json`,
    output: makeOutput('system'),
    hooks: hook,
  },
  sirh: {
    input: `${BASE_URL}/swagger/sirh/swagger.json`,
    output: makeOutput('sirh'),
    hooks: hook,
  },
  employee: {
    input: `${BASE_URL}/swagger/employee/swagger.json`,
    output: makeOutput('employee'),
    hooks: hook,
  },
  dfc: {
    input: `${BASE_URL}/swagger/dfc/swagger.json`,
    output: makeOutput('dfc'),
    hooks: hook,
  },
  dsi: {
    input: `${BASE_URL}/swagger/dsi/swagger.json`,
    output: makeOutput('dsi'),
    hooks: hook,
  },
  coreRh: {
    input: `${BASE_URL}/swagger/core-rh/swagger.json`,
    output: makeOutput('core-rh'),
    hooks: hook,
  },
  chefSecteur: {
    input: `${BASE_URL}/swagger/chef-secteur/swagger.json`,
    output: makeOutput('chef-secteur'),
    hooks: hook,
  },
  paie: {
    input: `${BASE_URL}/swagger/paie/swagger.json`,
    output: makeOutput('paie'),
    hooks: hook,
  },
});
