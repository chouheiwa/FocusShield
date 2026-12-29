// Fullscreen Detection Blocker
// Hides fullscreen state and events from the page without disabling fullscreen itself.

(function () {
    'use strict';

    const nativeToString = Function.prototype.toString;
    const forgedToString = new WeakMap();

    function forgeToString(fn, text) {
        forgedToString.set(fn, text);
        return fn;
    }

    function makeGetter(prop, value) {
        const fn = function () { return value; };
        try {
            Object.defineProperty(fn, 'name', { value: `get ${prop}`, configurable: true });
        } catch (e) {}
        return forgeToString(fn, `function get ${prop}() { [native code] }`);
    }

    function makeSetter(prop) {
        const fn = function () {};
        try {
            Object.defineProperty(fn, 'name', { value: `set ${prop}`, configurable: true });
        } catch (e) {}
        return forgeToString(fn, `function set ${prop}() { [native code] }`);
    }

    function fakeNative(fn, name) {
        try {
            Object.defineProperty(fn, 'name', { value: name, configurable: true });
        } catch (e) {}
        return forgeToString(fn, `function ${name}() { [native code] }`);
    }

    const toString = function () {
        if (forgedToString.has(this)) return forgedToString.get(this);
        return nativeToString.call(this);
    };
    fakeNative(toString, 'toString');
    Object.defineProperty(Function.prototype, 'toString', {
        value: toString,
        writable: true,
        configurable: true,
        enumerable: false
    });

    const fullscreenProps = {
        fullscreenElement: null,
        webkitFullscreenElement: null,
        webkitCurrentFullScreenElement: null,
        mozFullScreenElement: null,
        msFullscreenElement: null,
        fullscreen: false,
        webkitIsFullScreen: false,
        webkitFullScreen: false,
        mozFullScreen: false,
        msFullscreen: false,
        fullscreenEnabled: true,
        webkitFullscreenEnabled: true,
        mozFullScreenEnabled: true,
        msFullscreenEnabled: true
    };

    Object.entries(fullscreenProps).forEach(([prop, value]) => {
        try {
            Object.defineProperty(Document.prototype, prop, {
                get: makeGetter(prop, value),
                configurable: true,
                enumerable: true
            });
        } catch (e) {}
    });

    const handlerProps = [
        'onfullscreenchange',
        'onwebkitfullscreenchange',
        'onmozfullscreenchange',
        'onMSFullscreenChange',
        'onfullscreenerror',
        'onwebkitfullscreenerror',
        'onmozfullscreenerror',
        'onMSFullscreenError'
    ];

    handlerProps.forEach(prop => {
        try {
            Object.defineProperty(Document.prototype, prop, {
                get: makeGetter(prop, null),
                set: makeSetter(prop),
                configurable: true,
                enumerable: true
            });
        } catch (e) {}
    });

    const blockedEvents = new Set([
        'fullscreenchange',
        'webkitfullscreenchange',
        'mozfullscreenchange',
        'MSFullscreenChange',
        'fullscreenerror',
        'webkitfullscreenerror',
        'mozfullscreenerror',
        'MSFullscreenError'
    ]);

    const originalAddEventListener = EventTarget.prototype.addEventListener;

    const addEventListener = function (type, listener, options) {
        if (blockedEvents.has(type)) {
            return;
        }
        return originalAddEventListener.call(this, type, listener, options);
    };
    fakeNative(addEventListener, 'addEventListener');
    Object.defineProperty(EventTarget.prototype, 'addEventListener', {
        value: addEventListener,
        writable: true,
        configurable: true,
        enumerable: true
    });

    const fullscreenPseudo = /:(?:-[a-z]+-)?full-?screen\b/gi;

    function hideFullscreenSelector(selector) {
        if (typeof selector !== 'string') return selector;
        return selector.replace(fullscreenPseudo, ':not(*)');
    }

    function patchSelectorMethod(target, name) {
        const original = target[name];
        if (typeof original !== 'function') return;
        const patched = function (selector) {
            return original.call(this, hideFullscreenSelector(selector));
        };
        fakeNative(patched, name);
        try {
            Object.defineProperty(target, name, {
                value: patched,
                writable: true,
                configurable: true,
                enumerable: true
            });
        } catch (e) {}
    }

    ['matches', 'webkitMatchesSelector', 'closest', 'querySelector', 'querySelectorAll'].forEach(name => {
        patchSelectorMethod(Element.prototype, name);
    });
    ['querySelector', 'querySelectorAll'].forEach(name => {
        patchSelectorMethod(Document.prototype, name);
    });
})();
