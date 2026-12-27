<script setup lang="ts">
import { ref } from "vue";
import Carousel from "./carousel.vue";

const LUNCH = ["Tuna", "Salmon", "Egg", "Squid", "Yellowtail", "Eel"];
const DINNER = ["Urchin", "Roe", "Shrimp", "Octopus", "Mackerel", "Scallop", "Crab"];

const isLunch = ref(true);
</script>

<template>
  <Carousel :key="String(isLunch)" :items="isLunch ? LUNCH : DINNER" />
  <p>
    <button type="button" @click="isLunch = !isLunch">Change the menu</button>
  </p>
</template>
