<script lang="ts">
  // The finding detail drawer (route /reports/<id>), ported from Angular's finding-detail component: a dimmed
  // backdrop and a drawer at the right edge with the finding's details, its due text, a status form and the
  // history newest first; "Finding not found" for an unknown ID. The ×, a backdrop click and Esc call `onClose`.
  // The form follows Angular's reactive form: a comment error shows once the comment is edited or left, the
  // unchanged-status error once the select is left or the comment edited, and "Update status" is enabled only
  // while the form is valid (finding-form.ts holds the rules).
  import { FINDING_STATUSES, type FindingStatus } from '$lib/core/models/security.models';
  import { notifications } from '$lib/core/services/notifications.svelte';
  import { securityData } from '$lib/core/services/security-data.svelte';
  import SeverityBadge from '$lib/shared/components/SeverityBadge.svelte';
  import StatusBadge from '$lib/shared/components/StatusBadge.svelte';
  import { dayMonthYear, dueStatus } from '$lib/shared/format';
  import {
    COMMENT_MAX_LENGTH,
    COMMENT_MIN_LENGTH,
    commentInvalid,
    historyDate,
    statusFormValid,
    validateStatusForm,
  } from './finding-form';

  interface Props {
    id: string;
    onClose: () => void;
  }

  let { id, onClose }: Props = $props();

  const finding = $derived(securityData.getFindingById(id));
  const overdue = $derived(!!finding && securityData.isOverdue(finding));
  const history = $derived(finding ? finding.history.slice().reverse() : []);

  // Form state: the values and Angular's touched (left) and dirty (edited by the person) flags.
  let status: FindingStatus | '' = $state('');
  let comment = $state('');
  let statusTouched = $state(false);
  let commentTouched = $state(false);
  let commentDirty = $state(false);

  const errors = $derived(validateStatusForm({ status, comment }, finding?.status));
  const valid = $derived(statusFormValid(errors));
  const showCommentError = $derived(commentInvalid(errors) && (commentDirty || commentTouched));
  const showStatusError = $derived(errors.statusUnchanged && (statusTouched || commentDirty));

  function reset(current: FindingStatus) {
    status = current;
    comment = '';
    statusTouched = false;
    commentTouched = false;
    commentDirty = false;
  }

  // Angular resets the form when another finding is shown (a new ID), not when the same one changes.
  let shownId: string | null = null;
  $effect.pre(() => {
    const f = finding;
    if (!f) {
      shownId = null;
      return;
    }
    if (f.id !== shownId) {
      shownId = f.id;
      reset(f.status);
    }
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!finding || !valid || !status) {
      statusTouched = true;
      commentTouched = true;
      return;
    }
    const updated = securityData.updateFindingStatus(finding.id, status, comment);
    if (updated) {
      notifications.show(`Finding ${updated.id} updated to "${updated.status}"`, 'success');
      reset(updated.status);
    }
  }

  // Angular @HostListener('document:keydown.escape').
  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') onClose();
  }

  // Angular number:'1.1-1' (en-US): exactly one decimal.
  const oneDecimal = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
</script>

<svelte:document onkeydown={onKeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Esc closes, as Angular) -->
<div class="backdrop" onclick={onClose}></div>
<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role (Angular's markup: aside role="dialog") -->
<aside class="drawer" role="dialog" aria-label="Finding details">
  {#if finding}
    <header class="drawer-header">
      <div>
        <div class="drawer-id mono">{finding.id}</div>
        <h2 class="drawer-title">{finding.title}</h2>
        <div class="drawer-badges">
          <SeverityBadge severity={finding.severity} />
          <StatusBadge status={finding.status} />
          <span class="due" class:overdue>{dueStatus(finding.dueDate)}</span>
        </div>
      </div>
      <button type="button" class="close-btn" aria-label="Close" onclick={onClose}>×</button>
    </header>

    <div class="drawer-body">
      <section>
        <h3>Description</h3>
        <p>{finding.description}</p>
      </section>

      <dl class="facts">
        <div><dt>Domain</dt><dd>{finding.domain}</dd></div>
        <div><dt>Asset</dt><dd class="mono">{finding.asset}</dd></div>
        <div><dt>Owner</dt><dd>{finding.owner}</dd></div>
        <div><dt>CVSS Score</dt><dd>{oneDecimal(finding.cvssScore)}</dd></div>
        <div><dt>Discovered</dt><dd>{dayMonthYear(finding.discoveredOn)}</dd></div>
        <div><dt>Due Date</dt><dd>{dayMonthYear(finding.dueDate)}</dd></div>
      </dl>

      <section>
        <h3>Recommended Remediation</h3>
        <p>{finding.remediation}</p>
      </section>

      <section class="update">
        <h3>Update Status</h3>
        <form onsubmit={submit} novalidate>
          <label for="status-select">New status</label>
          <select id="status-select" bind:value={status} onblur={() => (statusTouched = true)}>
            {#each FINDING_STATUSES as s (s)}
              <option value={s}>{s}</option>
            {/each}
          </select>
          {#if showStatusError}
            <div class="error">Select a status different from the current status.</div>
          {/if}

          <label for="comment">Comment</label>
          <textarea
            id="comment"
            rows="3"
            maxlength={COMMENT_MAX_LENGTH}
            placeholder="Describe the action taken (min. {COMMENT_MIN_LENGTH} characters)"
            bind:value={comment}
            oninput={() => (commentDirty = true)}
            onblur={() => (commentTouched = true)}
          ></textarea>
          <div class="form-row">
            {#if showCommentError}
              <span class="error">
                {#if errors.commentRequired}Comment is required.{/if}
                {#if errors.commentTooShort}Comment must be at least {COMMENT_MIN_LENGTH} characters.{/if}
              </span>
            {/if}
            <span class="counter">{comment.length}/{COMMENT_MAX_LENGTH}</span>
          </div>

          <button type="submit" class="btn btn-primary" disabled={!valid}>Update status</button>
        </form>
      </section>

      <section>
        <h3>History</h3>
        <ol class="timeline">
          {#each history as entry, i (i)}
            <li>
              <div class="tl-head">
                <StatusBadge status={entry.status} />
                <span class="tl-date">{historyDate(entry.date)}</span>
              </div>
              <div class="tl-comment">{entry.comment}</div>
              <div class="tl-by">by {entry.updatedBy}</div>
            </li>
          {/each}
        </ol>
      </section>
    </div>
  {:else}
    <header class="drawer-header">
      <h2 class="drawer-title">Finding not found</h2>
      <button type="button" class="close-btn" aria-label="Close" onclick={onClose}>×</button>
    </header>
    <div class="drawer-body">
      <p>No finding exists with ID <strong class="mono">{id}</strong>.</p>
    </div>
  {/if}
</aside>

<style>
  /* Angular's finding-detail.component.css, as is. */
  .backdrop {
    position: fixed;
    inset: 0;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(11, 37, 69, 0.35);
    z-index: 40;
  }
  .drawer {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: 480px;
    max-width: 100%;
    background: var(--surface);
    box-shadow: -8px 0 24px rgba(0, 0, 0, 0.15);
    z-index: 50;
    display: flex;
    flex-direction: column;
  }
  .drawer-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding: 20px 24px 16px;
    border-bottom: 1px solid var(--border);
  }
  .drawer-id { font-size: 12px; color: var(--text-muted); }
  .drawer-title { margin: 4px 0 10px; font-size: 18px; color: var(--text-strong); }
  .drawer-badges { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .due { font-size: 12px; color: var(--text-muted); }
  .due.overdue { color: var(--sev-critical); font-weight: 600; }
  .close-btn {
    border: none; background: transparent; font-size: 24px; line-height: 1;
    cursor: pointer; color: var(--text-muted);
  }
  .drawer-body { padding: 8px 24px 24px; overflow-y: auto; flex: 1; }
  h3 {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
    margin: 18px 0 6px;
  }
  p { margin: 0; font-size: 14px; line-height: 1.5; }
  .facts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 16px;
    margin: 18px 0 0;
    padding: 14px;
    background: var(--surface-alt);
    border-radius: 6px;
  }
  .facts dt { font-size: 11px; color: var(--text-muted); }
  .facts dd { margin: 2px 0 0; font-size: 13px; font-weight: 600; }
  .update form { display: flex; flex-direction: column; gap: 6px; }
  .update label { font-size: 12px; font-weight: 600; color: var(--text-muted); margin-top: 4px; }
  .update textarea { resize: vertical; }
  .update .btn { align-self: flex-start; margin-top: 6px; }
  .form-row { display: flex; justify-content: space-between; align-items: center; min-height: 18px; }
  .error { color: var(--sev-critical); font-size: 12px; }
  .counter { font-size: 11px; color: var(--text-muted); margin-left: auto; }
  .timeline { list-style: none; margin: 0; padding: 0 0 0 12px; border-left: 2px solid var(--border); }
  .timeline li { padding: 0 0 14px 12px; position: relative; }
  .timeline li::before {
    content: '';
    position: absolute;
    left: -19px;
    top: 4px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--accent);
  }
  .tl-head { display: flex; justify-content: space-between; align-items: center; }
  .tl-date { font-size: 11px; color: var(--text-muted); }
  .tl-comment { font-size: 13px; margin-top: 4px; }
  .tl-by { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
</style>
