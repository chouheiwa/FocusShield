// Focus Detection Blocker
// Hides blur, focus, visibility, mouse-leave and hasFocus state from the page.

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

    ['onblur', 'onfocus', 'onmouseleave', 'onmouseout'].forEach(prop => {
        try {
            Object.defineProperty(window, prop, {
                get: makeGetter(prop, null),
                set: makeSetter(prop),
                configurable: true,
                enumerable: true
            });
        } catch (e) {}
    });

    ['onvisibilitychange', 'onwebkitvisibilitychange', 'onmouseleave', 'onmouseout'].forEach(prop => {
        try {
            Object.defineProperty(Document.prototype, prop, {
                get: makeGetter(prop, null),
                set: makeSetter(prop),
                configurable: true,
                enumerable: true
            });
        } catch (e) {}
    });

    const originalAddEventListener = EventTarget.prototype.addEventListener;

    const addEventListener = function (type, listener, options) {
        if (this === window && (type === 'blur' || type === 'focus')) {
            return;
        }

        if (this === document && (type === 'visibilitychange' || type === 'webkitvisibilitychange')) {
            return;
        }

        if ((this === window || this === document || this === document.body || this === document.documentElement) &&
            (type === 'mouseleave' || type === 'mouseout')) {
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

    const visibilityProps = {
        hidden: false,
        visibilityState: 'visible',
        webkitHidden: false,
        webkitVisibilityState: 'visible'
    };

    Object.entries(visibilityProps).forEach(([prop, value]) => {
        try {
            Object.defineProperty(Document.prototype, prop, {
                get: makeGetter(prop, value),
                configurable: true,
                enumerable: true
            });
        } catch (e) {}
    });

    const hasFocus = function () { return true; };
    fakeNative(hasFocus, 'hasFocus');
    Object.defineProperty(Document.prototype, 'hasFocus', {
        value: hasFocus,
        writable: true,
        configurable: true,
        enumerable: true
    });
})();
