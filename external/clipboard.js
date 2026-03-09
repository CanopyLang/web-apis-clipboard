// Canopy Clipboard FFI — navigator.clipboard binding
//
// Imported in Clipboard module via:
//   foreign import javascript "external/clipboard.js" as ClipboardFFI


// ============================================================================
// WRITING
// ============================================================================


/**
 * Write plain text to the clipboard using navigator.clipboard.writeText.
 * Returns a Task that succeeds with () or fails with an Error.
 *
 * @canopy-type String -> Task Clipboard.Error ()
 * @name writeText
 */
var writeText = function(text) {
	return _Scheduler_binding(function(callback) {
		try {
			if (!navigator || !navigator.clipboard || !navigator.clipboard.writeText) {
				callback(_Scheduler_fail({ $: 'ApiUnavailable' }));
				return;
			}
			navigator.clipboard.writeText(text).then(
				function() {
					callback(_Scheduler_succeed(_Utils_Tuple0));
				},
				function(err) {
					callback(_Scheduler_fail(_clipboard_classifyWriteError(err)));
				}
			);
		} catch (e) {
			callback(_Scheduler_fail({ $: 'ApiUnavailable' }));
		}
	});
};


/**
 * Write clipboard items with rich content using navigator.clipboard.write.
 * Converts Canopy ClipboardItem records to browser ClipboardItem objects.
 *
 * @canopy-type List Clipboard.Item.ClipboardItem -> Task Clipboard.Error ()
 * @name writeItems
 */
var writeItems = function(canopyItems) {
	return _Scheduler_binding(function(callback) {
		try {
			if (!navigator || !navigator.clipboard || !navigator.clipboard.write) {
				callback(_Scheduler_fail({ $: 'ApiUnavailable' }));
				return;
			}

			var itemArray = _List_toArray(canopyItems);
			var jsItems = [];

			for (var i = 0; i < itemArray.length; i++) {
				var representations = _List_toArray(itemArray[i].items);
				var blobParts = {};

				for (var j = 0; j < representations.length; j++) {
					var tuple = representations[j];
					var mimeType = _clipboard_mimeTypeToString(tuple.a);
					var rep = tuple.b;

					if (rep.$ === 'TextContent') {
						blobParts[mimeType] = new Blob([rep.a], { type: mimeType });
					} else {
						// BinaryContent - rep.a is a Bytes value (ArrayBuffer)
						blobParts[mimeType] = new Blob([rep.a], { type: mimeType });
					}
				}

				jsItems.push(new ClipboardItem(blobParts));
			}

			navigator.clipboard.write(jsItems).then(
				function() {
					callback(_Scheduler_succeed(_Utils_Tuple0));
				},
				function(err) {
					callback(_Scheduler_fail(_clipboard_classifyWriteError(err)));
				}
			);
		} catch (e) {
			callback(_Scheduler_fail(_clipboard_classifyWriteError(e)));
		}
	});
};


// ============================================================================
// READING
// ============================================================================


/**
 * Read plain text from the clipboard using navigator.clipboard.readText.
 *
 * @canopy-type () -> Task Clipboard.Error String
 * @name readText
 */
var readText = function(_unit) {
	return _Scheduler_binding(function(callback) {
		try {
			if (!navigator || !navigator.clipboard || !navigator.clipboard.readText) {
				callback(_Scheduler_fail({ $: 'ApiUnavailable' }));
				return;
			}
			navigator.clipboard.readText().then(
				function(text) {
					callback(_Scheduler_succeed(text));
				},
				function(err) {
					callback(_Scheduler_fail(_clipboard_classifyReadError(err)));
				}
			);
		} catch (e) {
			callback(_Scheduler_fail({ $: 'ApiUnavailable' }));
		}
	});
};


/**
 * Read all clipboard items using navigator.clipboard.read.
 * Converts browser ClipboardItem objects to Canopy ClipboardItem records.
 *
 * @canopy-type () -> Task Clipboard.Error (List Clipboard.Item.ClipboardItem)
 * @name readItems
 */
var readItems = function(_unit) {
	return _Scheduler_binding(function(callback) {
		try {
			if (!navigator || !navigator.clipboard || !navigator.clipboard.read) {
				callback(_Scheduler_fail({ $: 'ApiUnavailable' }));
				return;
			}

			navigator.clipboard.read().then(
				function(jsItems) {
					var convertPromises = jsItems.map(function(jsItem) {
						return _clipboard_convertJsItem(jsItem);
					});
					return Promise.all(convertPromises);
				},
				function(err) {
					callback(_Scheduler_fail(_clipboard_classifyReadError(err)));
				}
			).then(
				function(canopyItems) {
					if (canopyItems) {
						callback(_Scheduler_succeed(_List_fromArray(canopyItems)));
					}
				},
				function(err) {
					callback(_Scheduler_fail(_clipboard_classifyReadError(err)));
				}
			);
		} catch (e) {
			callback(_Scheduler_fail({ $: 'ApiUnavailable' }));
		}
	});
};


// ============================================================================
// PERMISSIONS
// ============================================================================


/**
 * Request clipboard-read permission via the Permissions API.
 *
 * @canopy-type () -> Task Clipboard.Error (Capability.Permitted ())
 * @name requestReadPermission
 */
var requestReadPermission = function(_unit) {
	return _Scheduler_binding(function(callback) {
		try {
			if (!navigator || !navigator.permissions || !navigator.permissions.query) {
				// If Permissions API is unavailable, assume prompt state
				callback(_Scheduler_succeed({ $: 'Prompt', a: _Utils_Tuple0 }));
				return;
			}
			navigator.permissions.query({ name: 'clipboard-read' }).then(
				function(status) {
					callback(_Scheduler_succeed(_clipboard_permissionToCapability(status.state)));
				},
				function(err) {
					// Some browsers do not support querying clipboard-read
					callback(_Scheduler_succeed({ $: 'Unknown', a: _Utils_Tuple0 }));
				}
			);
		} catch (e) {
			callback(_Scheduler_succeed({ $: 'Unknown', a: _Utils_Tuple0 }));
		}
	});
};


/**
 * Check the current clipboard-read permission state without prompting.
 *
 * @canopy-type () -> Task Clipboard.Error (Capability.Permitted ())
 * @name checkReadPermission
 */
var checkReadPermission = function(_unit) {
	return _Scheduler_binding(function(callback) {
		try {
			if (!navigator || !navigator.permissions || !navigator.permissions.query) {
				callback(_Scheduler_succeed({ $: 'Unknown', a: _Utils_Tuple0 }));
				return;
			}
			navigator.permissions.query({ name: 'clipboard-read' }).then(
				function(status) {
					callback(_Scheduler_succeed(_clipboard_permissionToCapability(status.state)));
				},
				function(err) {
					callback(_Scheduler_succeed({ $: 'Unknown', a: _Utils_Tuple0 }));
				}
			);
		} catch (e) {
			callback(_Scheduler_succeed({ $: 'Unknown', a: _Utils_Tuple0 }));
		}
	});
};


// ============================================================================
// FEATURE DETECTION
// ============================================================================


/**
 * Check if the Clipboard API is available.
 *
 * @canopy-type () -> Task Never (Capability.Available ())
 * @name isAvailable
 */
var isAvailable = function(_unit) {
	return _Scheduler_binding(function(callback) {
		try {
			if (typeof navigator !== 'undefined' && navigator.clipboard) {
				if (navigator.clipboard.read && navigator.clipboard.write) {
					callback(_Scheduler_succeed({ $: 'Supported', a: _Utils_Tuple0 }));
				} else {
					callback(_Scheduler_succeed({ $: 'PartialSupport', a: _Utils_Tuple0 }));
				}
			} else {
				callback(_Scheduler_succeed({ $: 'LegacySupport', a: _Utils_Tuple0 }));
			}
		} catch (e) {
			callback(_Scheduler_succeed({ $: 'LegacySupport', a: _Utils_Tuple0 }));
		}
	});
};


// ============================================================================
// INTERNAL HELPERS
// ============================================================================


/**
 * Classify a write error from the Clipboard API into a Canopy Error type.
 */
function _clipboard_classifyWriteError(err) {
	if (!err) {
		return { $: 'WriteFailed', a: 'Unknown error' };
	}
	var name = err.name || '';
	var message = err.message || String(err);

	if (name === 'NotAllowedError') {
		if (message.indexOf('permission') !== -1 || message.indexOf('denied') !== -1) {
			return { $: 'PermissionDenied' };
		}
		return { $: 'NotAllowed' };
	}
	if (name === 'SecurityError') {
		return { $: 'NotAllowed' };
	}
	if (name === 'TypeError' && message.indexOf('type') !== -1) {
		return { $: 'UnsupportedType', a: message };
	}
	return { $: 'WriteFailed', a: message };
}


/**
 * Classify a read error from the Clipboard API into a Canopy Error type.
 */
function _clipboard_classifyReadError(err) {
	if (!err) {
		return { $: 'ReadFailed', a: 'Unknown error' };
	}
	var name = err.name || '';
	var message = err.message || String(err);

	if (name === 'NotAllowedError') {
		if (message.indexOf('permission') !== -1 || message.indexOf('denied') !== -1) {
			return { $: 'PermissionDenied' };
		}
		return { $: 'NotAllowed' };
	}
	if (name === 'SecurityError') {
		return { $: 'NotAllowed' };
	}
	return { $: 'ReadFailed', a: message };
}


/**
 * Convert a browser permission state string to a Capability.Permitted value.
 */
function _clipboard_permissionToCapability(state) {
	switch (state) {
		case 'granted':
			return { $: 'Granted', a: _Utils_Tuple0 };
		case 'denied':
			return { $: 'Denied', a: _Utils_Tuple0 };
		case 'prompt':
			return { $: 'Prompt', a: _Utils_Tuple0 };
		default:
			return { $: 'Unknown', a: _Utils_Tuple0 };
	}
}


/**
 * Convert a Canopy MimeType to its string representation.
 */
function _clipboard_mimeTypeToString(mimeType) {
	switch (mimeType.$) {
		case 'TextPlain': return 'text/plain';
		case 'TextHtml': return 'text/html';
		case 'ImagePng': return 'image/png';
		case 'CustomMime': return mimeType.a;
		default: return 'application/octet-stream';
	}
}


/**
 * Convert a browser ClipboardItem to a Canopy ClipboardItem record.
 * Returns a Promise that resolves to the Canopy record.
 */
function _clipboard_convertJsItem(jsItem) {
	var types = jsItem.types;
	var blobPromises = types.map(function(mimeStr) {
		return jsItem.getType(mimeStr).then(function(blob) {
			return { mimeStr: mimeStr, blob: blob };
		});
	});

	return Promise.all(blobPromises).then(function(results) {
		var representations = [];

		var pending = results.length;
		if (pending === 0) {
			return { items: _List_Nil };
		}

		return new Promise(function(resolve) {
			var items = new Array(results.length);
			var completed = 0;

			results.forEach(function(result, index) {
				var mimeType = _clipboard_mimeTypeFromString(result.mimeStr);
				var blob = result.blob;

				if (result.mimeStr.indexOf('text/') === 0) {
					blob.text().then(function(text) {
						items[index] = _Utils_Tuple2(mimeType, { $: 'TextContent', a: text });
						completed++;
						if (completed === results.length) {
							resolve({ items: _List_fromArray(items) });
						}
					});
				} else {
					blob.arrayBuffer().then(function(buffer) {
						items[index] = _Utils_Tuple2(mimeType, { $: 'BinaryContent', a: new DataView(buffer) });
						completed++;
						if (completed === results.length) {
							resolve({ items: _List_fromArray(items) });
						}
					});
				}
			});
		});
	});
}


/**
 * Convert a MIME type string to a Canopy MimeType value.
 */
function _clipboard_mimeTypeFromString(str) {
	switch (str) {
		case 'text/plain': return { $: 'TextPlain' };
		case 'text/html': return { $: 'TextHtml' };
		case 'image/png': return { $: 'ImagePng' };
		default: return { $: 'CustomMime', a: str };
	}
}
