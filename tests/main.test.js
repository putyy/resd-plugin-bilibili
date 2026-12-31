const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const name of ['video-detail', 'html-detail']) {
  test(name + ' previews the same DASH pair used for the MP4 download', () => {
    const plugin = vm.createContext({});
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8'), plugin);
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures', name + '.json'), 'utf8'));
    const updates = (data.observations || [data.observation]).flatMap(obs => plugin.onObservation(obs).resources);
    const resource = updates.find(item => item.tracks?.length);
    assert.ok(resource.capabilities.includes('preview'));
    assert.equal(resource.preview.renderer, 'video');
    const ids = [resource.preview.trackId, resource.preview.audioTrackId];
    const plan = plugin.createDownloadPlan({resource});
    assert.deepEqual(ids.map(id => resource.tracks.find(track => track.id === id).role), ['video', 'audio']);
    assert.deepEqual(ids.map(id => plan.inputs.find(input => input.id === id).url), data.expected.resourceUrls);
    assert.deepEqual(Array.from(plan.pipeline[0].inputs), ids);
    assert.equal(plan.pipeline[0].executor, 'builtin.media.mux');
    assert.ok(updates.filter(item => !item.tracks?.length).every(item => !item.preview));
  });
}
