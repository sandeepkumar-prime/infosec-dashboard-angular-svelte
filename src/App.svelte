<script lang="ts">
  import { DEFAULT_APP_CONFIG } from './lib/core/config/app-config';

  const config = DEFAULT_APP_CONFIG;
</script>

<main>
  <h1>{config.appName}</h1>
  <p>{config.organization}</p>
</main>
