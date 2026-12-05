import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';

// Card #68, AC3: no app code changes; every other existing test unchanged and passing; pipeline green on the
// pull request and on main after merge.
// Every existing test file and test helper (tests/, and the unit tests in src/), the test configuration and the
// pipeline, as git blob ids on main eb178de. Card #32's AC6 file is left out: AC1 guards it (only its wait may
// change). App code is not pinned here, so a later app card cannot turn this test red on main: that this card
// changes no app code is read from the pull request's diff against main (card file), as are the passing tests and
// the green pipeline. When main moves, these ids follow main at the merge (standing answer SA-5), recorded in
// the card file. The pipeline checks out one commit only, so recorded ids are used, not a diff.
const RECORDED = {
  '.github/workflows/ci.yml': '3f3dc251bb5171a292cb092d799f07a1ffb90570',
  'src/lib/core/config/app-config.test.ts': 'def43674cd22db10fc9b738963c6789ba2a795a9',
  'src/lib/core/layout/layout.test.ts': '7a3c5e16af97b69bc0873850375ec409b82b098a',
  'src/lib/core/services/finding-query.test.ts': 'd72dd4682da3fd56eca059071a6f5890f3197690',
  'src/lib/features/reports/finding-form.test.ts': '2e0ab7c349ecddfcb095eee99cab7674fa522a8c',
  'src/lib/shared/charts.test.ts': 'fd70c4b698ea873b910d2295d7fdb36c6b8e4236',
  'src/lib/shared/format/day-month-year.test.ts': 'a9b5c7682caf6e04d056e6d31198ca4bb014d090',
  'tests/acceptance/AC1-sveltekit-static-spa.test.js': 'c1790283f0c854c5d5e35cc0bd65b2fb08b9e1e5',
  'tests/acceptance/AC1-workflow-triggers.test.js': 'caea6f4f985108aa2633f902215d6304d841e23a',
  'tests/acceptance/AC2-install-build-test.test.js': 'acd49c6654fcfa81290fea1968f92f2e2f320c8d',
  'tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh': 'ca42bdbe0b0ad8894426c53213e6b038148590f7',
  'tests/acceptance/AC4-minimal-app.test.js': '77b68750d000c9ace416ab0054962988d29ee23a',
  'tests/acceptance/AC5-required-check-on-main.sh': '62dd43fbd50d75f2fe2c081e65b6bd83cfed9dfc',
  'tests/acceptance/card-27/AC1-posture-score.test.js': '04b30542ee5583dc98caf855fb967bc23daeed35',
  'tests/acceptance/card-27/AC2-total-assets.test.js': '65e1d3bfbf6c0a16cc353c9f22663599f37e9d76',
  'tests/acceptance/card-27/AC3-risk-cards.test.js': 'bbb2b087890f48119208748a1de352179268ffc6',
  'tests/acceptance/card-27/AC4-incidents-and-resolved.test.js': '3d37e2c36956dbd294697e89f65069d9a7d3339f',
  'tests/acceptance/card-27/AC5-overdue-banner.test.js': 'ef71a1ea1b9b9281d67db41b52f1fe3c793ad6f5',
  'tests/acceptance/card-27/AC6-hover-lift.test.js': '500e020b73396c89c7fd8994b88cd1e8f5c92bbe',
  'tests/acceptance/card-27/AC7-pipes.test.js': '4ac469a70351ffead6f2cf71cb43c7f322f53a70',
  'tests/acceptance/card-27/AC7-stat-card.dom.test.js': '95aab3f365cd4e00b17faea36b4dc78c482655e5',
  'tests/acceptance/card-27/AC7-store.test.js': 'd4a61722df16b91d212fcb7c21d9ff7ea36bc526',
  'tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js': '48120c5cc7f7e6a8277f17677deb180fae281e8b',
  'tests/acceptance/card-27/dashboard.js': '1613f3b507f7a2b62e1ac1aa515680282ad67056',
  'tests/acceptance/card-28/AC1-risk-distribution.test.js': 'e22874d5ebe992a67d4f416dcf86e808e6df40b3',
  'tests/acceptance/card-28/AC2-findings-trend.test.js': 'c8042964a89056bb6f27cceca412b95da9b60d96',
  'tests/acceptance/card-28/AC3-domain-overview.test.js': 'e5b9aa6a4422a3a581c6fb8248fda75c185f3a52',
  'tests/acceptance/card-28/AC4-asset-coverage.test.js': '4dacd0279dcbff0fdf0aa79d85ca09f26e96155f',
  'tests/acceptance/card-28/AC5-active-incidents.test.js': '146892adffc3d78ae311382cda5d12ea12403f4b',
  'tests/acceptance/card-28/AC6-panel-layout.test.js': '18678ada1b49e6fcf121d4d692c2c601fcead902',
  'tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js': '0927e940921d9c5bbec5b0748bc986ad6a49926a',
  'tests/acceptance/card-28/panels.js': '129619b2b76c0b25f7f4e4f5290bba2a79035cc8',
  'tests/acceptance/card-29/AC1-recent-alerts-list.test.js': '5c009d937151cf5a424ef44e6ca506469e6d7ea8',
  'tests/acceptance/card-29/AC2-acknowledge.test.js': 'ee38ff51034ae2367773599c5ab85313ed453e4e',
  'tests/acceptance/card-29/AC3-unacknowledged-only.test.js': 'c0d12ba9add59d0c79306aea2bc1f846a6d265b9',
  'tests/acceptance/card-29/AC4-empty-state.test.js': 'da9cfd026e7e379ceeeb35d9eeca1c5d6b1e360f',
  'tests/acceptance/card-29/AC5-toast-store.test.js': '77a26403773a442aeb7908b7664629e26ec8bfe2',
  'tests/acceptance/card-29/AC5-toasts.test.js': '4cdb48f1a6833168c0c48028e92054ae8da6a114',
  'tests/acceptance/card-29/AC6-builds-existing-tests-unchanged.test.js': 'b239018389cca3bb54f3cdcddb2a29b74e45b3d3',
  'tests/acceptance/card-29/alerts.js': 'a1f67a346ceacec2d6f6a1fec06063bb7cc5be75',
  'tests/acceptance/card-30/AC1-count-and-default-order.test.js': 'cbbabc9114e35b44910af46ebd303d6739d48ec3',
  'tests/acceptance/card-30/AC2-row-contents.test.js': 'e96bb0bb4e5bcbde3567710494bd95a3859c3dd3',
  'tests/acceptance/card-30/AC2-row-title-and-overdue-spacing.test.js': '0207b84b73dc889e35acfbc0895df0868815a3bd',
  'tests/acceptance/card-30/AC3-overdue-rows.test.js': 'c16681fa22c3d9765820736fcb7904e02a3994be',
  'tests/acceptance/card-30/AC4-header-sorting.test.js': 'e2acf2e923289a1807cf2a23ce31dbadc6f5b9fd',
  'tests/acceptance/card-30/AC5-empty-state.dom.test.js': 'b123ab442326a853403f7bf4f9c118cf1f7f7338',
  'tests/acceptance/card-30/AC5-ported-finding-query-specs.test.js': 'dc62882905312d7876879e8e1eaf89f1385e0d68',
  'tests/acceptance/card-30/AC5-search-domain-and-overdue-day.test.js': '2dcca72666eaea43d74bc13bfd5b164134d6118a',
  'tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js': '1a28b5aabf1000d9890a7bd992a8514c89c7074f',
  'tests/acceptance/card-30/reports.js': '8097100c6d0be3de024017226dae8967d28bc393',
  'tests/acceptance/card-31/AC1-search.test.js': '754530b11cd850801f3525682bdbd2f1753cf7b1',
  'tests/acceptance/card-31/AC2-clear-and-slash-key.test.js': 'bcb862ae849d42b6b999b61753647e25074c8c21',
  'tests/acceptance/card-31/AC3-severity-status-overdue.test.js': '8ef8c096a0b370db90dbe151d8e968ecd3395129',
  'tests/acceptance/card-31/AC4-reset-filters.test.js': '15c3059ddef570dc08f35c9f97c7ee0f01951bd6',
  'tests/acceptance/card-31/AC5-sort-with-filters.test.js': 'fa357eefb557bfbe605db8292827813812b4bdfd',
  'tests/acceptance/card-31/AC6-address-presets-filters.test.js': 'a5f07cb461ae8e2c2b72852786831f5850a8a9f1',
  'tests/acceptance/card-31/AC7-dashboard-links.test.js': '080f67269a9d326bcade4061565ed1d590b95f9b',
  'tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js': '92920a5965506052b921de5af09064787254a6a7',
  'tests/acceptance/card-31/filters.js': '194ed4fffc468f8eaf5c2f44b9000007f8f4e08a',
  'tests/acceptance/card-32/AC1-open-by-row-or-address.test.js': '4f83ef0cd14c5644b96193292800c5162c101b50',
  'tests/acceptance/card-32/AC2-details-due-text-history.test.js': '22af4466b1d7cc100f2dfbc79b753919ad212089',
  'tests/acceptance/card-32/AC3-not-found.test.js': 'bdabe53e89e5be7d418bd265d6866faf6a082a9b',
  'tests/acceptance/card-32/AC4-three-ways-to-close.test.js': '5f062faa3b06443301e777a7a5f3e1bd1e0a2e7d',
  'tests/acceptance/card-32/AC5-form-validation.test.js': '38ba61626a60e1d8737e6120d4e0f08cb240a400',
  'tests/acceptance/card-32/AC7-builds-existing-tests-unchanged.test.js': '53c90b0a59470aeafd3b1dda08721f03230a4923',
  'tests/acceptance/card-32/drawer.js': 'e331e759af75ccc58d7531ce7482f61894b00da6',
  'tests/acceptance/card-33/AC1-export-all-rows.test.js': 'c77582fa6513f84ba13344ed995a6b341d39c3f5',
  'tests/acceptance/card-33/AC2-file-bytes.test.js': '7e361093c8e1b19b70091cf6d54c306cc321ac8f',
  'tests/acceptance/card-33/AC3-filter-and-sort-followed.test.js': '0142a9becf3da5f31ec517e4e608b63c4b58efdd',
  'tests/acceptance/card-33/AC4-nothing-to-export.test.js': 'c6ef9765682e64bb36a2be1f725dd884b1c6d119',
  'tests/acceptance/card-33/AC5-ported-csv-export-specs.test.js': '654b55f50a068ceba9ce652138fed0705fd6a5a0',
  'tests/acceptance/card-33/AC6-export-button.test.js': '218b7c0ec70ef3bd42b91e55911ac3314b6633f9',
  'tests/acceptance/card-33/AC7-builds-existing-tests-unchanged.test.js': '1968af322b352763002801907f7b57ac0813e893',
  'tests/acceptance/card-33/export.js': '701985b0ea76277806b48c2bda4b8cacc932fef1',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js': '9422bc8111b9dbc40490123dcfe252b8de8202c3',
  'tests/acceptance/card-36/AC2-header.test.js': '96b21174c2e721b3be239f9c90037b3ae17a7251',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js': 'ba4e8590e0476e4ee1b5c5692c4a057d8e04f252',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js': 'd8245cdfd55ecc6a45352efa873857e76126f806',
  'tests/acceptance/card-36/AC5-tab-titles.test.js': '3b2a479b08a07f49891d8b7227c2774c0c3dd706',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js': 'b8eb800e1c0b305425c03f90973bf96d08a87bec',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js': '0db255fc71846749e9ac00b1354dfff2b8cad459',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js': '60f128c802ac665d0dfd6a14b173ca05facd9c23',
  'tests/acceptance/card-36/browser.js': '003e6edc141d6caf74d43b3efbb70a6c5f1a5cf4',
  'tests/acceptance/card-42/AC1-close-waits-for-chrome.test.js': '4f2c24389bf04cb9ad4f7687a5fa667e1b546170',
  'tests/acceptance/card-42/AC2-profile-removal-retried.test.js': 'b9174581048dcc7bc9341f9d87fb8563fe8aebf6',
  'tests/acceptance/card-42/AC3-workaround-gone.test.js': 'c7b0a747254fb8b130b68b3f23afe99a8de02a63',
  'tests/acceptance/card-42/AC4-existing-tests-unchanged.test.js': '211a481d953fca46a156f7c7c74a0138cc80f77f',
  'tests/acceptance/card-46/AC1-parallel-chrome-startup.test.js': '233f13f9bd8c3a4b5a3cbef599ae5b539c2811e0',
  'tests/acceptance/card-46/AC2-existing-tests-unchanged.test.js': '91c0f82773bf5cd501c6bd60fe46ab503902048b',
  'tests/acceptance/card-49/AC1-close-order.test.js': 'bb157bb89f2a9dfe3081bcd5dc7922733cc8b827',
  'tests/acceptance/card-49/AC1-server-close-waits-for-open-requests.test.js': '2169d32ec1e03f985eb2e407b280b02fc89bde4c',
  'tests/acceptance/card-49/AC2-missing-file-error-response.test.js': 'b223b39077955653793cf4de166227803385eb44',
  'tests/acceptance/card-49/AC3-existing-tests-unchanged.test.js': '562e9b8d67074b917ce6e26978649098eb7b03bc',
  'tests/acceptance/card-49/serve-child.js': 'b665b9ba7d15d80e81cbb97d9343e14a1e2dee19',
  'tests/acceptance/card-49/site.js': 'd8e571acf167d14bcd0acf7c44996647fc7c39b4',
  'tests/acceptance/card-52/AC1-one-list-of-test-file-ids.test.js': 'd77b840e3d950a24884df5361d986509585f8567',
  'tests/acceptance/card-52/AC2-earlier-pin-tests-read-the-list.test.js': '07d3e8fc44457cbc372d517234cd8de94f1827cf',
  'tests/acceptance/card-52/AC3-helper-change-touches-no-pin.test.js': '3fb814769e2f922877be0a1eea78ed1b4e60049f',
  'tests/acceptance/card-52/AC4-pins-refresh-command.test.js': 'edb205f5952d645b81315ff165fcc7d391fa6fbd',
  'tests/acceptance/card-52/AC5-helpers-export-what-tests-import.test.js': '8ba0786e5f140ed107472294922fdd4add0ba0b6',
  'tests/acceptance/card-52/AC6-builds-in-pipeline-on-node-24.test.js': '4750ad8a664b03d672914352b1a563a540b4dbd8',
  'tests/acceptance/card-52/files.js': 'c9e0eaabe9b6170d6552fca033d4a67ae50cbd6b',
  'tests/acceptance/kit-build.js': '84306ffece2dfe4769978cdca05df3f44ee100cd',
  'tests/acceptance/pins.js': 'ae22c63662438b66a55470354aecbb699e285449',
  'tests/acceptance/workflow.js': '3912861cc8691985912a6d4697143dae1740da3f',
  'vite.config.js': '753e109e68a2303a057f80810c42bee72a9b9fb3',
};

const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

describe('AC3 every other existing test unchanged (app code: the pull request diff)', () => {
  it('AC3.1 every existing test, helper, the test configuration and the pipeline, but card #32 AC6 file, are as on main eb178de', () => {
    const changed = [];
    for (const [file, id] of Object.entries(RECORDED)) {
      const path = resolve(root, file);
      if (!existsSync(path)) changed.push(`${file} (missing)`);
      else if (blobId(readFileSync(path)) !== id) changed.push(file);
    }
    expect(changed).toEqual([]);
  });
});
