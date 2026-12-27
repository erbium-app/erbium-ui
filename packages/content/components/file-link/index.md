---
title: "File Link"
description: "Load a file on request and offer a download when it is ready."
---

## Usage

Import `FileLink` from `@erbium/ui/blocks/file-link`. Pass a `FileRef` from `@erbium-ui/react/session` and your storage resolver.

```tsx
<FileLink file={file} resolveFile={resolveFile} fallback="File unavailable" />
```

The first activation loads the file. The button shows progress and blocks repeated requests. When the file is ready, activate the download link to save it. Keyboard focus follows the button to the link if you stayed on the button.

## Storage

Keep the file ID, byte count and media type in history. In `resolveFile`, authorize the request and verify the stored type and size against the reference. Return a fresh object URL or an HTTPS URL without embedded credentials. File Link checks the media type syntax and URL before displaying the link. It cannot verify the contents of a remote response. For cross-origin downloads, configure your server to send `Content-Disposition: attachment`.

File Link revokes object URLs when the file changes or the component unmounts, even if the request finishes later. Give each request its own object URL.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `file` | `FileRef` | The file to resolve. Its ID supplies the suggested filename. |
| `resolveFile` | `(file: FileRef) => Promise<string>` | Called when someone activates Load. Reject if access fails. |
| `fallback` | `ReactNode` | Announced for an invalid reference, unsafe URL or failed request. Defaults to “File unavailable”. |
| `className` | `string` | Applied to the button, download link or fallback. |
