<script lang="ts">
  import { onMount } from 'svelte'

  let {
    id,
    type,
    title,
  }: {
    id: string
    type: 'next-match'
    title: string
  } = $props()

  const randomValues = new Uint32Array(4)
  crypto.getRandomValues(randomValues)
  const randomPrefix = Array.from(randomValues, (value) => value.toString(36).slice(-1)).join('')
  const frameName = $derived(`${randomPrefix}_fussballde_widget-${id}`)
  let height = $state('180px')

  onMount(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://next.fussball.de') return
      if (event.data?.type !== 'fussballde_widget:resize' || event.data?.iframeName !== frameName) return
      const nextHeight = Number(event.data.height)
      if (Number.isFinite(nextHeight) && nextHeight > 0) height = `${nextHeight}px`
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  })
</script>

<div class="fussballde-widget" data-id={id} data-type={type}>
  <iframe
    src={`https://next.fussball.de/widget/${type}/${id}`}
    name={frameName}
    {title}
    style:height
    frameborder="0"
    scrolling="no"
  ></iframe>
</div>
