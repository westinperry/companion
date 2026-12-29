<script lang="ts">
  import { Companion, WindingTrail, createAnchors, type Character, type Phase, type Stop } from '@westinperry/companion';
  import { Group } from 'three';

  let { model = '/RobotExpressive.glb' }: { model?: string } = $props();
  const scenario = new URLSearchParams(location.search).get('case');
  const base: Character = {
    model,
    scale: .48, floor: .01, yaw: 0, speed: 1.5,
    art: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>', alt: 'Robot',
    clips: { idle: 'Idle', walk: 'Walking', hello: 'Wave' }, joints: {}, sockets: {}
  };
  let actor = $state.raw(scenario === 'clip' ? { ...base, clips: { ...base.clips, hello: 'Wav' } } : base);
  const anchors = createAnchors();
  const stop: Stop = { id: 'desk', actions: [{ id: 'hello', label: 'Wave', text: 'Hi', steps: [{ clip: 'hello', duration: 1 }] }] };
  let shown = $state(true);
  let visible = $state(true);
  let message = $state('');
  let activeLook = $state('default');
  const desk = {
    id: 'desk', label: 'Greet', x: .5, y: .5, clip: 'hello', duration: .5,
    onEvent: ({ type }: { type: string }) => { message = type; }
  };
  const looksActor: Character = {
    ...base,
    looks: { graduate: ['Cap'], photographer: ['Camera'] },
    async customize(model) {
      for (const name of ['Cap', 'Camera']) {
        const node = new Group();
        node.name = name;
        model.add(node);
      }
    }
  };
  const corners = [{ x: .12, y: .5 }, { x: .88, y: .5 }];
  const changingStations = [
    { ...desk, id: 'cap', label: 'Wear cap', x: .34, at: .28, look: 'graduate', lookCue: 'swap',
      steps: [{ duration: .4 }, { duration: .15, event: 'swap' }] },
    { ...desk, id: 'camera', label: 'Wear camera', x: .64, at: .69, look: 'photographer' },
    { ...desk, id: 'reset', label: 'Reset outfit', x: .86, at: .94, look: 'default' }
  ].map(station => ({ ...station, onEvent: ({ type, look }: { type: string; look?: string }) => {
    message = type;
    if (look) activeLook = look;
  } }));
</script>

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (actor = { ...base, model: '/RobotExpressive.glb' })}>Repair</button>
<p data-message>{message}</p>
{#if !shown}
  <p>Removed</p>
{:else if scenario === 'landing'}
  <div style="height:300px"></div>
  <div data-landing style="width:360px;height:160px;margin:auto" {@attach anchors.register(stop)}></div>
  <div style="height:3000px"></div>
  <Companion {anchors} {actor} />
{:else if scenario === 'static'}
  <section><div style="height:300px"></div><WindingTrail {actor} /></section>
{:else if scenario === 'looks-pane' || scenario === 'looks-trail'}
  <button onclick={() => (visible = !visible)}>Toggle actor</button>
  <output>{activeLook}</output>
  <section style="position:relative;height:500px;max-width:800px">
    <WindingTrail actor={looksActor} mode={scenario === 'looks-trail' ? 'trail' : 'pane'}
      stations={changingStations} path={corners} showAgent={visible} speed={3} />
  </section>
{:else}
  <section style="position:relative;height:500px;max-width:800px">
    <WindingTrail {actor} mode="pane" stations={scenario === 'duplicate' ? [desk, desk] : [desk]} />
  </section>
{/if}
