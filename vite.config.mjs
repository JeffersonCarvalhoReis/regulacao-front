// Plugins
import tailwindcss from "@tailwindcss/vite";
import Vue from "@vitejs/plugin-vue";
import AutoImport from "unplugin-auto-import/vite";
import Fonts from "unplugin-fonts/vite";
import Components from "unplugin-vue-components/vite";
import { VueRouterAutoImports } from "unplugin-vue-router";
import VueRouter from "unplugin-vue-router/vite";
import Layouts from "vite-plugin-vue-layouts-next";
import Vuetify, { transformAssetUrls } from "vite-plugin-vuetify";

// Utilities
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

// Identificador único deste build. Vai para o bundle (__APP_BUILD_ID__) e para
// o version.json, permitindo ao app detectar que há uma versão nova publicada.
const buildId = Date.now().toString(36);

const versionFile = () => ({
    name: "version-file",
    generateBundle() {
        this.emitFile({
            type: "asset",
            fileName: "version.json",
            source: JSON.stringify({ id: buildId }),
        });
    },
});

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        versionFile(),
        VueRouter(),
        Layouts(),
        Vue({
            template: { transformAssetUrls },
        }),
        // https://github.com/vuetifyjs/vuetify-loader/tree/master/packages/vite-plugin#readme
        Vuetify({
            autoImport: true,
            styles: {
                configFile: "src/styles/settings.scss",
            },
        }),
        tailwindcss(),
        Components(),
        Fonts(),
        AutoImport({
            imports: [
                "vue",
                VueRouterAutoImports,
                {
                    pinia: ["defineStore", "storeToRefs"],
                },
            ],
            dirs: ["src/composables/utils"],
            dts: "src/auto-imports.d.ts",
            eslintrc: {
                enabled: true,
                filepath: "./.eslintrc-auto-import.json",
                globalsPropValue: true,
            },
            vueTemplate: true,
        }),
    ],
    define: {
        "process.env": {},
        __APP_BUILD_ID__: JSON.stringify(buildId),
    },
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
        extensions: [".js", ".json", ".jsx", ".mjs", ".ts", ".tsx", ".vue"],
    },
    server: {
        host: "0.0.0.0",
        port: 80,
        allowedHosts: ["localhost", "frontend"],
        hmr: {
            host: "localhost",
            protocol: "ws",
            port: 80,
        },
    },

    css: {
        preprocessorOptions: {
            sass: {
                api: "modern-compiler",
            },
            scss: {
                api: "modern-compiler",
            },
        },
    },
});
