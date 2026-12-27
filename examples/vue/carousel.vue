<script setup lang="ts">
import { createKaitenScroller, type KaitenScroller } from "kaiten-scroller";
import { onBeforeUnmount, onMounted, ref } from "vue";
import "../carousel.css";

/** Change `key` together with `items` to recreate it */
defineProps<{ items: string[] }>();

const scroller = ref<HTMLElement>();
const list = ref<HTMLElement>();
const state = ref({ count: 0, current: 0 });
let kaiten: KaitenScroller | undefined;

onMounted(() => {
  if (!scroller.value || !list.value) return;
  kaiten = createKaitenScroller({
    scroller: scroller.value,
    list: list.value,
    onChange: (next) => {
      state.value = next;
    },
  });
});

onBeforeUnmount(() => kaiten?.destroy());
</script>

<template>
  <div>
    <div ref="scroller" class="scroller">
      <ul ref="list">
        <li v-for="item in items" :key="item">{{ item }}</li>
      </ul>
    </div>
    <button type="button" @click="kaiten?.send(-1)">Previous</button>
    <output>{{ state.count > 0 ? `${state.current + 1} / ${state.count}` : "" }}</output>
    <button type="button" @click="kaiten?.send(1)">Next</button>
  </div>
</template>
