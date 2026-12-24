// SWC preserves comments inside template literals. Strip GLSL line comments
// and indentation before compiling for the browser. Retain newlines for
// preprocessor directives and shader compile diagnostics. A part of a shader
// kept in its own string starts with a "// glsl" line.
module.exports = function shaders(source) {
  return source.replace(/`(?:#version 300 es|\/\/ glsl)\n[^`]*`/g, (shader) =>
    shader
      .replace(/\/\/[^\n]*/g, "")
      .replace(/^[ \t]+|[ \t]+$/gm, "")
      .replace(/[ \t]*([(),;={}])[ \t]*/g, "$1"),
  );
};
