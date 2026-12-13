# One Button

Implementation handoff based on `e3e4f9da`. Merge action behavior first. Preserve the existing visual options. Migrate CopyButton in a separate commit after the shared behavior passes its automated tests. The style audit stays in `todo/18-closed-apis.md` and is outside this task.

Paths below are relative to `packages/ui/src` unless qualified. `C` means `components`, `S` means `packages/showcase/src`, `D` means `packages/content/components`, and `T` means `packages/ui/test`. Line numbers refer to the audit, before migration.

## Decisions

1. **Automatically show feedback for a returned promise.** On an uncontrolled action, a thenable starts loading. Fulfillment shows success and rejection shows error. Labels customize text. No opt-in flag. Controlled actions and navigation links follow their respective owners. Document the synchronous escape hatch below.
2. **Use strings for feedback.** `loadingLabel`, `successLabel` and `errorLabel` take plain text only. Button supplies the icons. Children still accept React content for the idle label. This narrows the old ReactNode labels (`C/stateful-button.tsx:18-36`) and gives assistive technology the same unambiguous wording.
3. **Keep a short confirmation open while it runs.** Block Escape, outside dismissal and Cancel during bounded, non-cancellable work. For long work, provide a real cancellation action. The operation owner handles cancellation and stale results. Never leave a user trapped behind an indefinitely pending request.
4. **Keep lg, icon-lg, embedded and all other Button styles.** No variant, size, class export, lint or visual migration here. This includes AlertDialogCancel's style props. See “Separate style work” below.
5. **Preserve one DOM root.** Keep one persistent status output inside the action. Require layout, focus, composition and announcement tests before accepting the merge. No adjacent sibling by default and no CopyButton suppression context.
6. **Let CopyButton control Button.** Clipboard owns the operation and timeout. Button owns the visible feedback and announcement. Repeated copies remain possible during success, including persistent success.

### Composition

- Keep one action and one navigation overload, plus ButtonShortcut. Keep the action signature last for ComponentProps inference (`C/button.tsx:228-260`). Export the action type as `ButtonProps` and the phase as `ButtonState`. Keep Base UI's render callback state distinct.
- Apply Vercel's avoid-boolean-props, children-over-render-props and lift-state rules. Keep the local action lifecycle private to Button. Lift only what siblings read. Dialog owns open and recovery text. Form owns submission. Keep the existing shortcut context (`C/button.tsx:41-43,263-287`). No public async hook, provider, new headless entry or feedback parts.
- Apply building-components' composition, polymorphism, types and accessibility references. Forward the React 19 ref, native events, children, class merging, skeleton hints and parent slots to one interactive element. Keep render targets stable across phases. Reuse existing control, icon and error tokens.

### Upstream boundary

Base paths here are under `/Volumes/AlirezaDev/Codes/Packages/base-ui`. Read `B` as `packages/react/src` and `E` as `docs/src/app/(docs)/react/components`.

- `B/button/Button.tsx:18-57` and `B/internals/use-button/useButton.ts:94-119,177-230` supply native props including click and DOM error, refs, render, nativeButton, disabled, focusableWhenDisabled and keyboard activation. Keep them. Base's state describes disabled. Add only the action lifecycle, status text, timing and rejection channel below. Observe the consumer's return **before** a merged event handler can discard it. Never await inside Base's activation logic.
- `E/form/demos/hero/tailwind/index.tsx:15-21` awaits work in submit. `E/alert-dialog/demos/detached-triggers-controlled/tailwind/index.tsx:11-15` controls open at the root. Follow those ownership boundaries. Neither requires Button to know about forms or dialogs.
- Keep Erbium's typed `to` and `href` via TargetLink, navigation role, preload, refs and shortcut support (`C/link.tsx:113-168`, `C/button.tsx:93-149`). No action state, timers, promise interception, render or nativeButton on navigation. For a custom action target retain Base's `render` and matching `nativeButton`. Forward props and ref. Never nest interactive elements.
- Size and variant come from `classes/button.ts:3-52`. Hotkey, hotkeyContainer, KbdHint and ButtonShortcut remain the TanStack integration (`C/button.tsx:45-91,202-220,263-287`). No new shortcut or overlay part.

### What triggers feedback

Put this example in `D/button/index.md`. A caller whose router or toast already owns the result should return nothing. An `async` function always returns a promise, even with no explicit return. A synchronous callback that discards an operation must still handle rejection.

```tsx
// Button owns feedback
<Button onClick={() => save()}>Save</Button>

// Navigation owns feedback. Prefer Button to or href for a destination.
<Button onClick={() => { void navigate().catch(reportError) }}>Continue</Button>
```

Audit actual return values including named callbacks, concise arrows and wrappers. A fulfilled `false` is still fulfillment. A merged handler may discard a promise. Use controlled state where the operation lives above the target.

### Action contract

Add these fields to the native action branch only. Keep Base's contextual click event type and ordinary handler assignability. Inspect the runtime return as unknown, including promises resolving to values.

```ts
type ButtonState = "idle" | "loading" | "success" | "error";

interface ButtonFeedback {
  state?: ButtonState;
  onStateChange?: (next: ButtonState) => void;
  onActionError?: (reason: unknown) => void;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  successDuration?: number;
  errorDuration?: number;
}
```

`ButtonFeedback` is private. Default announcements are empty, “Loading”, “Success” and “Failed”. Localize loading text for speech. Show only the spinner, check or error glyph unless success or error text was supplied. Icon sizes always use speech only for text. Defaults follow `C/stateful-button.tsx:18-36,51-59,139-144`.

| Owner | Who changes phase | What blocks activation | Who resets |
| --- | --- | --- | --- |
| Uncontrolled Button | Button observes the returned thenable | Loading, success and same-tick operation guard | Button after 1500 ms success or 3000 ms error |
| Controlled Button | Parent passes state | Loading and explicit disabled | Parent applies idle. With onStateChange, Button requests idle after the configured delay |
| Form and questionnaire | Adapter or host | Loading and explicit success lock | Accept Button's idle request |
| CopyButton | Clipboard hook | Only an outstanding write or explicit disabled | Clipboard timeout alone |

- **Uncontrolled** means `state === undefined`. Start idle. Use `#lib/use-controllable-state` (`lib/use-controllable-state.ts:3-23`). Guard reentry before invoking the handler. Release on synchronous return or throw. Preserve synchronous throws and default prevention. Detect callable `then` across realms. Request loading, then success or error. Clear the guard on both outcomes.
- **Controlled** means any supplied phase, including idle. Render it verbatim. Observe returned promises for rejection only. Never infer phases or echo props as changes. The owner guards overlapping operations. This closes the early return at `C/stateful-button.tsx:123-136`. Controlled success is deliberately actionable unless the owner disables it. Document this change from `C/stateful-button.tsx:109-116`. Keep the old success lock for submission by explicitly setting disabled and focusableWhenDisabled during success in both submit adapters. Combine with caller props using OR.
- **Settlement** follows `C/stateful-button.tsx:86-107`. Catch only the operation. Deliver the original rejection exactly once to `onActionError`, falling back to `globalThis.reportError`, even after unmount. Keep DOM `onError` intact. Keep observer exceptions separate and ensure a throwing state observer cannot bypass rejection reporting. Skip stale UI writes after unmount.
- **Reset** with one Base UI `useTimeout`. In controlled mode without onStateChange, schedule nothing. With a listener request idle, leaving the parent in control. Clear on phase exit, retry, listener removal or unmount. Restart only for a new terminal phase, newly enabled reset or changed active duration. Read the latest callback via an effect event. Replacing it must not extend the delay (`C/stateful-button.tsx:62-84`, `T/feedback.test.tsx:21-48`).

## Five migrations

Each pair shows the old use first.

```tsx
// 1. Plain action, unchanged
<Button onClick={openPicker}>Choose</Button>
<Button onClick={openPicker}>Choose</Button>

// 2. Return the job, including rejections
<StatefulButton onClick={save} successLabel="Saved" onError={showError}>Save</StatefulButton>
<Button onClick={save} successLabel="Saved" onActionError={showError}>Save</Button>

// 3. External pending, including an icon with a hidden name
<Button size="icon" loading={pending} onClick={start}><Download /><span className="sr-only">Download</span></Button>
<Button size="icon" state={pending ? "loading" : "idle"} onClick={start}><Download /><span className="sr-only">Download</span></Button>

// 4. Form adapter, unchanged at the call site
<form.SubmitButton successLabel="Saved">Save</form.SubmitButton>
<form.SubmitButton successLabel="Saved">Save</form.SubmitButton>

// 5. Confirm inside an alert dialog
<AlertDialogAction onClick={remove}>Delete</AlertDialogAction>

// After, inside a controlled root with title and description
<AlertDialog open={open} onOpenChange={(next) => {
  if (!pending) {
    setMessage("")
    setOpen(next)
  }
}}>
  <AlertDialogContent>
    <AlertDialogTitle>Delete draft?</AlertDialogTitle>
    <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
    {message && <p id={errorId}>{message}</p>}
    <AlertDialogFooter>
      <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
      <Button
        variant="error"
        aria-describedby={message ? errorId : undefined}
        onStateChange={(next) => setPending(next === "loading")}
        onActionError={(reason) => setMessage(messageFor(reason))}
        onClick={async () => {
          setMessage("")
          await remove()
          setOpen(false)
        }}
      >Delete</Button>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

### Confirmation policy

- **Short work.** Use a per-instance ID, empty message and pending false. The action never renders Close. Guard every dismissal path at the controlled root, including Escape and outside interaction. On rejection keep focus, show persistent recovery instructions inside the dialog and allow immediate retry or cancellation. Announce failure once through Button. On resolution close immediately and let the dialog restore focus. Clear stale messages on retry and reopen. See `C/alert-dialog.tsx:10-17,91-102,144-168` and `todo/16-async-states.md:83-92`.
- **Long work.** Lift pending and the current operation handle to the dialog owner. Drive Button with controlled state. Give Cancel and Escape the same explicit cancellation path. Ignore accidental outside dismissal. Abort the actual operation, wait for cancellation confirmation, then close and restore focus. Handle expected cancellation in the owner. Report genuine failure once and keep recovery available. Ignore stale completion after reopening. If the operation cannot be cancelled, allow dismissal with progress and outcome available outside the dialog. Describe that action as closing or continuing in the background.

## Rendering and accessibility

- Replace inline insertion with one stacked grid. Reserve the widest layer from first paint, center every layer in the same cell and inherit gap. Keep the idle content mounted and accessible through opacity changes. Mark all visual feedback aria-hidden. Preserve explicit aria-labelledby, then aria-label, otherwise reference the idle span by ID. Never drop sr-only children as in `C/button.tsx:187-194`. Require a name for icon buttons. Keep the spinner size map aligned with icon tokens (`C/button.tsx:26-39`).
- Keep exactly one action root. Start with `C/stateful-button.tsx:146-199`. Mount one persistent sr-only polite `<output>` inside the root, outside the fading grid, for actions with an onClick or supplied state. Update text in place and clear on idle. No live icon layers, wrapper, sibling output or global region. Leave static buttons and links alone. Preserve the root, ref and idle label across transitions.
- Scope phase styles to the inner grid. Use `data-button-state` for inspection, replacing StatefulButton's data-state and Button's data-loading (`C/stateful-button.tsx:147-198`, `C/button.tsx:175`). Preserve the parent's data-state, data-slot and other attributes. Check direct-child icon padding, sizing and gap selectors against the new grid.
- Compute `locked = state === "loading" || (!controlled && state === "success")`. Pass `disabled={disabled === true || locked}` and `focusableWhenDisabled={locked || focusableWhenDisabled}`. Force aria-busy during loading only, otherwise preserve caller ARIA. Prevent default for blocked clicks. Error unlocks immediately unless independently disabled. Keep locked feedback legible. Gate hotkey registration, hint and aria-keyshortcuts on the same eligibility, including explicit shortcut attributes. Keep ButtonShortcut in the idle layer for width. Re-enable on retry. Route activation through the element's click (`C/button.tsx:69-88`).

- Reuse the 150 ms opacity and translate treatment (`C/stateful-button.tsx:39-40,160-197`). Disable translation, transition and spinner motion under reduced motion. Keep logical spacing in RTL and visible glyphs, focus outline and text in forced colours. No colour-only result.
- Treat children as label content. Keep persistent effects beside the button in a positioned wrapper. In `S/border-beam/examples/border-beam-stopped.tsx:8-33` keep the observer, rename the type and element, and never feed the observed state back. Keep the beam outside the fading grid and out of hit testing. Update `D/border-beam/index.md:42-48` and `stopped.md:6`.

## Surface decisions

### Submission and feedback

- Keep `form.SubmitButton` and the standalone SubmitButton export. Fix type to submit and reserve state, onStateChange and action reporting for the adapter. Keep the TanStack subscription and falling edge in `C/form.tsx:645-696,717,821`. Clear the last outcome on start. While submitting show loading. On settle prefer isSubmitSuccessful, otherwise show error only if isValid at that edge. Invalid submissions go idle. Later edits must never convert validation into failure. Clear outcome on idle request. Keep Form's single reportError path (`C/form.tsx:730-737`). Do not return handleSubmit from click. Field errors, request detail and recovery stay with the caller.
- Keep QuestionnaireNext and QuestionnaireSubmit. Preserve caller cancellation, flow.advance and last-step validation. Next stays a navigation control. Submit renders Button and forwards controlled state, labels, durations and reset, without interpreting advance as an async job (`C/questionnaire.tsx:881-968`, `S/questionnaire/examples/questionnaire-submit-state.tsx:14-34,76`).
- Keep QRCodeDownload's custom render, file size and control size. Default render passes pending as loading or idle. Forward DOM onError unchanged and delete the special destructuring (`C/qr-code.tsx:181-207`).
- Migrate CopyButton in step 5. In step 4 remove its dependency on Button.loading so the intermediate commit builds. Leave its clipboard logic intact until step 5. Treat steps 4 and 5 as one release unit. Check the final single-output contract on CopyButton after step 5.

- Keep InputGroupButton for embedded spacing, xs/sm and icon equivalents, ghost default and type. Replace inherited loading with state (`C/input-group.tsx:102-135`). Keep Badge and InputGroup loading as passive busy indicators, with no lock or settlement. Preserve PasswordInput's group forwarding (`C/badge.tsx:66-107`, `C/input-group.tsx:79-98`, `C/password-input.tsx:346-361`).

### Containers and controls

- Remove AlertDialogAction and its slot. It only forwards to Button. Keep AlertDialogCancel as Close rendering Button. Retain its current defaults and variant and size props for the separate style audit (`C/alert-dialog.tsx:144-172`, `S/alert-dialog/examples/alert-dialog-error.tsx:67-70`, `todo/18-closed-apis.md:56`). Keep footer layout. Dialog, Sheet and Drawer retain Close targets and footer composition. Put async actions directly in footers (`C/dialog.tsx:93-105,160-185`, `C/sheet.tsx:107-119,145`, `C/drawer.tsx:312-324,384`). Preserve ToastAction's outline sm target and toast-owned lifecycle (`C/toast.tsx:21-24,206-235`). Let toast promises own their result when used.
- Keep group size inheritance, item override and joined edges. Test direct children and slot selectors (`C/button-group.tsx:15-51`, `lib/button-group-size.ts:4-12`). Preserve Toolbar roving focus, Calendar day semantics and NavigationMenu trigger styling through private classes (`C/toolbar.tsx:58-92`, `C/calendar.tsx:25-61`, `C/navigation-menu.tsx:97`). Leave Pagination's IntentButton, preloading, merged refs, active styles and page links unchanged (`C/pagination.tsx:12-33,139-169,412`). Map StepperNext guarding/finishing to controlled loading in its Button render target. Remove the inline spinner and keep Next/Finish naming (`C/stepper.tsx:370-397`).
- Keep existing Button targets and labels for menu triggers, carousel controls, chip removal, attachment actions, cascader search and clear, sidebar trigger and scroll jump. Preserve ref, slot, keyboard and disabled behavior (`C/menu.tsx:66`, `C/carousel.tsx:171,204,366`, `C/chip.tsx:105-135`, `C/attachment.tsx:156-157`, `C/cascader.tsx:242,260,421`, `C/sidebar.tsx:536-566`, `C/message-scroller.tsx:237-260`).
- Keep table actions separate from row loading. Keep Filters' noninteractive field segment styled privately. Preserve Lightbox close, VideoPlayer tooltip and fullscreen shortcut targets, ThemeToggle and BlockEditor menu controls (`blocks/data-table.tsx:244,310,364,445,499`, `blocks/filters.tsx:313-364`, `blocks/lightbox.tsx:298-323`, `blocks/video-player.tsx:382-448`, `blocks/theme-toggle.tsx:24-42`, `blocks/block-editor.tsx:186-266`). Preserve chart embedded styling (`charts/chart.tsx:325-336`).
- Keep editor command semantics, code language trigger and copy control. Retain private class reuse for block menu, link and toolbar (`editor/editor-block-menu.tsx:57`, `editor/editor-link.tsx:99`, `editor/editor-code-block.tsx:65,93`, `editor/editor.tsx:54`, `classes/editor.ts:12`). Do not change suggestion search status (`editor/editor-suggestion-menu.tsx:13`).

## CopyButton migration

`blocks/copy-button.tsx:16-47,102-168` and `lib/copy-to-clipboard.ts:42-108` split rendering from the clipboard controller. Keep the controller and `hooks/use-copy-to-clipboard.ts:10-32`. The hook’s copy method returns a `Promise<boolean>` and catches write failures. Returning it to an uncontrolled Button would show success for a failed write.

```tsx
// Inside the adapter. Forward remaining compatible props and the ref.
const state = clipboard.isPending
  ? "loading"
  : clipboard.status === "copied"
    ? "success"
    : clipboard.status;

return (
  <Button
    state={state}
    disabled={disabled}
    successLabel={successLabel ?? "Copied"}
    errorLabel={errorLabel ?? "Failed"}
    onClick={(event) => {
      onClick?.(event);
      if (!event.defaultPrevented) void clipboard.copyToClipboard(value);
    }}
  >
    {children}
  </Button>
);
```

- The default target is Button. Keep `render={<InputGroupButton ... />}` through the existing composition path (`S/copy-button/variants/input.tsx:23-26`). Pass controlled props to the target once. Never render Button inside Button. Preserve explicit target styling, hotkey, ref, icon-only default, caller aria-label, pending focus and the hook's synchronous write guard. Supply the idle copy glyph internally for icon-only use and a default accessible name of “Copy”. Keep visible custom children as the idle label.
- Keep value producers, onCopied, timeout, reset on value change and stale-write protection. Pass clipboard errors to the supplied clipboard onError or reportError once. Do not feed the hook's boolean back into Button settlement. Omit onStateChange and Button durations. The hook alone resets after 2000 ms by default. Zero persists until reset or another attempt. Pending takes priority over an old result (`lib/copy-to-clipboard.ts:44-71,118-122`).
- Delete CopyButton's output, duplicate visual layers and copy presentation context. Never add a suppression provider. Keep the output node stable. Test two identical outcomes even when React batches loading away. Preserve the hook's revision signal for that case by keying only the inner announcement text span in Button's shared implementation. Pass revision through an internal data attribute on composed targets if needed. No public revision prop, root remount or second region (`blocks/copy-button.tsx:160-165`, `T/feedback.test.tsx:50-70`).
- Remove CopyButtonIcon, CopyButtonLabel, CopyButtonLabelIdle, CopyButtonLabelCopied and CopyButtonLabelError (`blocks/copy-button.tsx:170-253`). Replace custom labels with `<CopyButton value={value} successLabel="Name copied!" errorLabel="Try again">Copy project name</CopyButton>`. Replace successMessage/errorMessage with string successLabel/errorLabel. Keep the clipboard callback onError distinct from Button's DOM handler by consuming it before forwarding. Preserve CopyButtonProps and the existing render callback state for compatible targets.
- **Menu exception.** MenuItem is its own interaction target (`C/menu.tsx:244-249`). Move the clipboard hook above the transient menu and invoke it synchronously from MenuItem's click. Preserve the label, caller action, keyboard selection and native dismissal. Have the surviving owner announce each result once via its existing toast or persistent status. No nested Button, raw clipboard write or hand-built copy icon (`scripts/controls-lint.mjs:224-255`). This keeps results available after the item unmounts.

## Separate style work

Keep style API changes out of this migration. Keep the existing recipe and spinner map (`classes/button.ts:3-52`, `C/button.tsx:26-39`). Leave these decisions for `todo/18-closed-apis.md:20-28,46-47,56-57,68` without editing that file here.

- **Embedded.** Keep it. The muted foreground, inset focus and transparent styling differ from ghost (`classes/button.ts:32-34`). Before later removal, move the field-specific appearance into InputGroupButton and review the chart and standalone callers (`C/input-group.tsx:102-135`, `charts/chart.tsx:325-336`).
- **Large sizes.** Keep lg and icon-lg. Recount actual Button and inherited ButtonGroup callers separately from other controls. Review Toggle's shared recipe, avatars and touch targets before deciding (`classes/toggle.ts:3-13`, `S/button-group/examples/button-group-size.tsx:24-28`, `S/avatar/examples/avatar-dropdown.tsx:22`, `S/menu/examples/menu-avatar.tsx:23`).
- **Variants.** Later evaluate default, secondary, outline, ghost, error and link as the closed set. Tinted ghosts also appear in `S/button/catalog.tsx:101-104` and `S/button/variants/variants.tsx:13-16`. Distinguish showcase declarations from applications. Keep all current spinner and toast launcher variants here (`S/spinner/examples/spinner-button.tsx:6-47`, `S/toast/examples/toast-types.tsx:19-55`).
- **Class exports.** Leave buttonVariants public for now. Later migrate `S/link/examples/link-demo.tsx:69-80`, `S/use-router-pending/examples/use-router-pending-demo.tsx:38-48` and both cards in `apps/docs/src/components/doc-page.tsx:241-253` to Button links preserving active styles, layout and preload. Then restrict the wildcard in `packages/ui/package.json:30-37` and add a lint rule with fixtures.

## Delete and merge

- Delete `C/stateful-button.tsx` and its import path. Replace StatefulButton, StatefulButtonProps and StatefulButtonState with Button, ButtonProps and ButtonState (`C/stateful-button.tsx:203-205`). Rename rejection onError to onActionError. Remove Button.loading including InputGroupButton's inherited prop in step 4. Remove AlertDialogAction and data-slot="alert-dialog-action" in step 6. No aliases, redirects or deprecation period.
- Remove CopyButton's pick of loading and its external loading override. Use disabled for outside lockout and isPending for actual copying. Explicitly omit DOM onError from CopyButton's native pick and pass the fallback at the clipboard boundary (`blocks/copy-button.tsx:35-47,99-124`, `D/copy-button/index.md:67`).
- Delete `S/stateful-button/catalog.tsx` after merging into `S/button/catalog.tsx`. Move the four `S/stateful-button/examples/stateful-button-{demo,failure,form,form-error}.tsx` to `S/button/examples/button-{async-demo,failure,form,form-error}.tsx` respectively. Rename local helpers and imports. Preserve `S/button/examples/button-demo.tsx:4`. Move `variants/{async-action,failure,tan-stack-form,form-error}.tsx` unchanged in basename to Button. Merge `variants/directions.tsx` into Button's loading-directions. Merge Button's WithSpinner into Loading and delete `S/button/variants/with-spinner.tsx` and `S/button/examples/button-spinner.tsx` (`packages/showcase/manifest.json:5620-5666`, `S/button/catalog.tsx:19,184-195,304-312`).
- Mirror those five story moves and merges for `D/stateful-button/{async-action,failure,tan-stack-form,form-error,directions}.md`. Merge `D/stateful-button/index.md:6-14` into `D/button/index.md`. Delete the old directories, `D/button/with-spinner.md`, the entry at `packages/content/src/sections.json:78` and URL `/docs/components/stateful-button`. Point all guidance to `/docs/components/button`.
- Regenerate away `apps/storybook/src/stories/stateful-button.stories.tsx:1`, UI item `@erbium/stateful-button` and dependencies in form, QR and questionnaire (`packages/ui/registry.json:1615,2249,2283,2666-2681`). Remove showcase items `stateful-button-{async-action,demo,directions,examples,failure,form,form-error,stories,tan-stack-form}`, `button-spinner` and `button-with-spinner` (`packages/showcase/registry.json:4871,5140,25783-26002`). Fold aggregates into Button. Regenerate both registry.json files, public/r indexes and matching item JSON, showcase manifest and story exports. Never patch generated files.

## Work, in order

Use small conventional commits. Keep each breaking rename atomic across source, callers, docs, tests and regenerated output. Include upgrade notes in `packages/content/changelog/<version>.md` for the chosen release. No changes to the control scale, style exports or unrelated primitives.

1. [x] **test(ui): pin button activation and composition**. Add `T/button.test.tsx` for link role, custom render, merged refs, type, default prevention, focus, shortcuts and group size inheritance. Record the direct-child structure of plain buttons and render targets.
2. [x] **test(ui): cover action settlement and submit recovery**. Extend `T/stateful-button.test.tsx:34-202` and `T/feedback.test.tsx:21-48`. Preserve success, error, retry, validation failure, reporting, both default delays, latest callback, explicit disabled false and unmount cleanup. Include invalid submission followed by an edit.
3. [x] **test(ui): pin clipboard timing and repeat activation**. Extend `T/feedback.test.tsx:50-70` and add `T/copy-button.test.tsx`. Test overlapping writes, repeated results, timeout zero, retry, value change, caller cancellation and custom targets before the adapter changes. Avoid assertions tied to obsolete part names.
4. [x] **feat(button)!: merge stateful button into button** (`9dfff879`). CopyButton already drives Button through `state`; its label parts remain for step 5.. Merge StatefulButton into `C/button.tsx`. Migrate `C/{form,questionnaire,qr-code,input-group,stepper}.tsx` and remove the loading pick and override in `blocks/copy-button.tsx:35-47,99-124`. Preserve Stepper's separate step announcement (`packages/react/src/stepper/parts.tsx:717-742,774-809`). Merge `T/stateful-button.test.tsx` into `T/button.test.tsx`, delete the former and update `T/feedback.test.tsx`. Move phase assertions to data-button-state.
   - [x] Move the catalogs, examples, Markdown and generated items listed above. Update `S/button/variants/{playground,loading,loading-directions}.tsx`, state controls in `S/button/catalog.tsx:74-105`, `S/spinner/examples/spinner-button.tsx:6-47`, border-beam-stopped and questionnaire-submit-state. Update `D/button/{index,loading,loading-directions}.md`, `D/spinner/{index,button}.md`, border-beam, copy-button, `D/questionnaire/submit-state.md:6`, `D/form/index.md:43,104` and `D/otp-field/index.md:71`. Check retained successLabel calls in `S/card/examples/card-demo.tsx:193`, form-demo:55, form-validation:95, otp-field-form:65, password-input-form:101,142 and qr-code-two-factor:60.
   - [x] **Required DOM tests.** Assert one direct action child with no adjacent output or wrapper. Keep the same element, ref, idle label and output across all phases. Test a single-child consumer, custom render, Base UI trigger and Close, inherited and explicit sizes, focus, keyboard and SSR hydration.
   - [ ] **Required layout tests.** Cover first, middle, last and only items in horizontal and vertical ButtonGroup, mixed links, plain and async actions, nested groups, InputGroup addons, Toolbar and alert dialog footers. Assert the direct-child order and slot relationships used by the rounding and spacing selectors (`C/button-group.tsx:15-28`). Those selectors largely use data-slot. Also exercise plain first-child, last-child and only-child selectors in a fixture. Require visual review of actual corners, joined borders, icon padding and stable width. DOM assertions alone cannot verify computed geometry.
   - [x] **Required interaction tests.** Cover same-tick and reentrant clicks, synchronous throw, cross-realm thenable, rejection after unmount, observer failure, controlled rejection, reset cleanup and busy hotkeys. Check uncontrolled success lock, controlled repeat activation, submit success lock, QR pending, questionnaire cancellation and validation recovery. Add type checks rejecting JSX feedback labels and action props on links.
   - [x] **Required accessibility tests.** Check one output per feedback action, no duplicate visual status, independent concurrent actions, explicit aria-labelledby and aria-label, sr-only icon names, aria-busy, focus retention and immediate retry. Include a delayed operation so loading can be heard. Check forced colours, RTL, reduced motion and long localized text in the review examples.
   - [ ] **Required owner review.** Request VoiceOver verification of loading, success and failure exactly once. An internal output under aria-busy can delay speech. If that happens, investigate placement outside the busy subtree while keeping the single-root and composition tests green. Do not silently add an adjacent output. Record actual results separately from automated checks.
5. [x] **refactor(copy-button)!: drive copy feedback through button** (`b9791eb6`). Menus use a new `CopyMenuItem` that reports in a toast, in place of moving the hook above each menu, so menu rows keep the copy icon.. Apply “CopyButton migration” in `blocks/copy-button.tsx`. Retain the controller and hook. Update the retired CopyButtonIcon guidance in `scripts/controls-lint.mjs:258` without changing the rule's scope. Update `T/copy-button.test.tsx` and `T/feedback.test.tsx` for one output, one timer, repeated identical outcomes, immediate recopy, persistent success, failures reported once, InputGroup forwarding and menu selection after popup unmount.
   - [x] Replace the removed parts in `apps/docs/src/components/{markdown.tsx:175-186,prompt-block.tsx:31-36}`, `S/copy-button/variants/buttons.tsx:16-26`, `S/button-group/examples/button-group-separator.tsx:11-12`, `S/code-block/variants/prompt.tsx:31-38`, `S/diff-view/variants/composition.tsx:36-41`, `S/relative-time/variants/card-zones.tsx:37-40` and `S/use-copy-to-clipboard/variants/custom-button.tsx:22-26`. Check forwarding through `blocks/code-panel.tsx:69-76`, `blocks/code-block.tsx:328-335`, `blocks/diff-view.tsx:490-498` and `blocks/file-view.tsx:129-133`.
   - [x] Migrate menu targets in `apps/website/src/routes/_app.tsx:101-104`, `S/button-group/examples/button-group-dropdown.tsx:51`, `S/input-group/examples/input-group-dropdown.tsx:39-45`, `S/menubar/examples/menubar-{demo,submenu}.tsx:79,65`, `S/context-menu/examples/context-menu-{groups,icons,submenu}.tsx:62,29,32`, `S/context-menu/variants/playground.tsx:33` and `S/{menu,menubar,context-menu}/variants/searchable.tsx:48,45,45`. Check every remaining CopyButton render target for feedback forwarding.
   - [x] Update `D/copy-button/index.md:20-79`, `D/code-block/index.md:87-107` and `D/use-copy-to-clipboard/index.md:8-18`. Replace the CopyButton-dependent StatefulIcon demo with a direct StatefulIcon example in `S/stateful-icon/examples/stateful-icon-demo.tsx:1-10` and update `D/stateful-icon/copy-feedback.md:6` to match. Keep the story focused on the icon.
6. [x] **refactor(alert-dialog)!: confirm with a button in the footer** (`cb1a55b0`). Long-operation cancellation and stale completion are documented, not yet tested.. Change `C/alert-dialog.tsx`, `S/alert-dialog/examples/alert-dialog-{basic,demo,error,media,small,small-media}.tsx`, `variants/playground.tsx`, catalog and `D/alert-dialog/index.md:17-64`. Add `examples/alert-dialog-async-confirm.tsx`, `variants/async-confirm.tsx`, `D/alert-dialog/async-confirm.md` and `T/alert-dialog.test.tsx`. Test pending dismissal, focus, inline failure, retry, success close and trigger restoration. Include long-operation cancellation, cancellation failure and stale completion after reopening. Keep AlertDialogCancel styling unchanged.

## Verification

- [ ] For each commit run `vp check <files>`, `vp fmt --check <markdown-and-json>`, `vp exec stylelint <css-files>` if needed, `vp check --no-fmt --no-lint` across importers and `vp test packages/ui/test`. Keep hooks enabled.
- [ ] For registry changes run `vp run registry`, inspect deletions and commit generated output with its sources. Run `vp run registry:check` after committing and `vp run docs:build`. Repeat the packages/apps search for retired names, links, parts and props. Keep passive loading props, style imports and other components' state vocabularies intact.
- [ ] Follow AGENTS.md. Use tests and checks only. Do not start a browser, dev server, Storybook or docs server. Hand off the step 4 visual and VoiceOver cases to the owner and leave them unchecked until verified.
