import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, clickExport, clearDownloads, waitForDownload, HEADER, F1001 } from './export.js';

// Scenarios F2 and F3, read from the downloaded file's bytes: the header, the F-1001 row (ISO dates, CVSS with
// one decimal), CR LF between lines and none after the last, and no byte-order mark, as the Angular writer.
describe('AC2 the file has the Angular header and F-1001 row, CR LF line ends with none after the last, and no byte-order mark', () => {
  let app;
  let setupError;
  let file;

  beforeAll(async () => {
    try {
      app = await openApp();
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => closeApp(app));

  async function exported() {
    if (file) return file;
    await openAt(app, setupError);
    clearDownloads(app);
    await clickExport(app.page);
    file = await waitForDownload(app);
    expect(file, 'a downloaded file').not.toBeNull();
    return file;
  }

  it('AC2.1 the first line is the header', async () => {
    const { bytes } = await exported();
    expect(bytes.toString('utf8').split('\r\n')[0]).toBe(HEADER);
  }, 60000);

  it('AC2.2 the F-1001 row is as the Angular app writes it', async () => {
    const { bytes } = await exported();
    expect(bytes.toString('utf8').split('\r\n')).toContain(F1001);
  }, 60000);

  it('AC2.3 lines end with CR LF, with no bare LF and no line break after the last line', async () => {
    const { bytes } = await exported();
    const text = bytes.toString('latin1');
    expect(text.split('\r\n').length).toBe(31);
    expect(text.replace(/\r\n/g, '').includes('\n')).toBe(false);
    expect(text.replace(/\r\n/g, '').includes('\r')).toBe(false);
    expect(text.endsWith('\n') || text.endsWith('\r')).toBe(false);
  }, 60000);

  it('AC2.4 there is no byte-order mark: the file starts with the bytes of "ID,"', async () => {
    const { bytes } = await exported();
    expect([...bytes.subarray(0, 3)]).toEqual([0x49, 0x44, 0x2c]);
  }, 60000);
});
