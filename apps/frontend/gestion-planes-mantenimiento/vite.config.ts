import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";

// https://vite.dev/config/
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
    }),
    react(),
    // React Compiler extrae las `mutationFn` de la fábrica `createCrudHooks` a nivel de módulo y
    // pierde el cierre sobre `config` (`ReferenceError: config is not defined` al mutar). Se
    // excluye solo ese archivo del preset; el resto de la app sigue optimizado.
    babel({
      exclude: [/shared[\\/]query[\\/]createCrudHooks\.ts$/],
      presets: [reactCompilerPreset()],
    }),
  ],
});
