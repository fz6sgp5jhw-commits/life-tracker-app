// Where the Lab's pages look for their own parts.
// The Lab lives inside a shadow root, so its ids (editor, rxPredict ...) and styles can't clash with the
// Library page around it. A shadow root has no document.getElementById shortcut for the page, so every Lab
// file asks here instead. lab-app.js calls setRoot() once, before any other Lab file looks anything up.
let root = document;
export const setRoot = (shadow) => { root = shadow; };
export const getRoot = () => root;
export const $ = (id) => root.getElementById(id);
export const first = (selector) => root.querySelector(selector);
export const all = (selector) => root.querySelectorAll(selector);
