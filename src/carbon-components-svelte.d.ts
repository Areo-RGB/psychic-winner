declare module 'carbon-components-svelte/src/*.svelte' {
  import { SvelteComponent } from 'svelte'

  export default class CarbonComponent extends SvelteComponent<
    Record<string, any>,
    Record<string, CustomEvent<any>>,
    Record<string, any>
  > {}
}
