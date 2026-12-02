const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      experimentalDecorators: true,
    },
    fileName: filename,
  });
  module._compile(result.outputText, filename);
};

const core = require('@angular/core');
const { SFGameRequestHandler } = require('../src/app/services/SFGameRequestHandler.ts');
const { SessionManager } = require('../src/app/services/SessionManager.ts');

function activeWheel(spins) {
  return `2/2/${spins}/${spins}/1792195201/3/0/0/0`;
}

function wheelSession(t) {
  const sessions = new SessionManager();
  const injector = core.createEnvironmentInjector([{ provide: SessionManager, useValue: sessions }]);
  t.after(() => injector.destroy());
  const handler = core.runInInjectionContext(injector, () => new SFGameRequestHandler());
  const character = new Array(40).fill(0);
  character[1] = 42;
  character[20] = 1;
  return {
    spins: () => sessions.current().wheelSpinsToday,
    login: () => handler.digestResponse({
      req: 'SFAccountCharLogin', params: null, server: 'test.sfgame.net',
      data: { ownplayersavecharacter: character.join('/'), wheelsactive: activeWheel(0) },
    }),
    update: data => handler.digestResponse({ req: 'Update', params: null, server: 'test.sfgame.net', data }),
  };
}

test('active wheel state initializes on login and reports the first three spins', async t => {
  const { spins, login, update } = wheelSession(t);
  await login();
  assert.equal(spins(), 0);

  for (const count of [1, 2, 3]) {
    await update({
      wheelsactive: activeWheel(count),
      wheelsresource: '2/5/5/3/53/0',
      wheelresult: count === 3 ? '0/3' : '9/3974',
    });
    assert.equal(spins(), count);
  }
});

test('only valid active wheel state updates the count', async t => {
  const { spins, login, update } = wheelSession(t);
  await login();

  await update({ wheelsactive: activeWheel(40), dailytasklist: '5/4/20/20/2' });
  assert.equal(spins(), 40);
  await update({ wheel: '0/12', wheelsresource: '2/5/5/3/53/0', wheelresult: '9/3974', dailytasklist: '5/4/1/20/2' });
  assert.equal(spins(), 40);
  await update({ wheelsactive: '2/2/3' });
  assert.equal(spins(), 40);
  await update({ wheelsactive: '2/2/invalid/invalid' });
  assert.equal(spins(), 40);
  await update({ wheelsactive: '2/2/4/5/1792195201/3/0/0/0', dailytasklist: '5/4/4/20/2' });
  assert.equal(spins(), 40);
  await update({ wheelsactive: activeWheel(0) });
  assert.equal(spins(), 0);
});
