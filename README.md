# canopy/web-apis-clipboard

Type-safe Clipboard API wrapper with capability-based security for reading and writing text and rich content.

## Overview

This package wraps the browser's async [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API) as Canopy Tasks with structured error handling. Browser security constraints (user activation, permissions) are encoded at the type level using the capability system from `canopy/capability`.

## Modules

- **Clipboard** -- Core read/write operations for text and rich content, permission management, and feature detection.
- **Clipboard.Item** -- Types for clipboard items with multiple MIME type representations (text, HTML, images).

## Quick Start

### Copy text to clipboard

```canopy
import Clipboard
import Capability exposing (UserActivated(..))

type Msg
    = CopyClicked UserActivated
    | CopyResult (Result Clipboard.Error ())

update msg model =
    case msg of
        CopyClicked activation ->
            ( model
            , Clipboard.writeText activation "Hello, clipboard!"
                |> Task.attempt CopyResult
            )

        CopyResult (Ok ()) ->
            ( { model | copied = True }, Cmd.none )

        CopyResult (Err err) ->
            ( { model | error = Just (Clipboard.errorToString err) }, Cmd.none )
```

### Read clipboard content

```canopy
import Clipboard
import Clipboard.Item as Item

type Msg
    = PasteClicked UserActivated
    | PasteResult (Result Clipboard.Error String)

update msg model =
    case msg of
        PasteClicked activation ->
            ( model
            , Clipboard.readText activation permission
                |> Task.attempt PasteResult
            )

        PasteResult (Ok text) ->
            ( { model | pasted = text }, Cmd.none )

        PasteResult (Err err) ->
            ( { model | error = Just (Clipboard.errorToString err) }, Cmd.none )
```

### Rich content with ClipboardItem

```canopy
import Clipboard.Item as Item exposing (MimeType(..))

-- Create an item with both HTML and text fallback
item = Item.fromTextWithHtml "Bold text" "<b>Bold</b> text"

-- Extract specific representations
Item.toText item  -- Just "Bold text"
Item.toHtml item  -- Just "<b>Bold</b> text"
Item.toPng item   -- Nothing
```

## Error Handling

All clipboard operations return `Task Clipboard.Error a` with these error variants:

| Error | Meaning |
|-------|---------|
| `PermissionDenied` | User denied clipboard permission |
| `NotAllowed` | No user activation or not a secure context |
| `ReadFailed String` | Browser error during read |
| `WriteFailed String` | Browser error during write |
| `UnsupportedType String` | MIME type not supported |
| `ApiUnavailable` | Clipboard API not present |

## Capability Integration

- **`UserActivated`** -- Required for all write operations and read operations. Enforces that clipboard access only happens in response to user gestures.
- **`Permitted ()`** -- Required for read operations. Obtained via `requestReadPermission`.
- **`Available ()`** -- Returned by `isAvailable` for feature detection.

## Dependencies

- `canopy/core` 1.0.0
- `canopy/json` 1.1.0
- `canopy/bytes` 1.0.0
- `canopy/capability` 1.0.0
