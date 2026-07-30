<template>
  <button @click="login">Sign in with Microsoft</button>
  <button @click="logout">Sign out</button>
</template>

<script setup>
const api = import.meta.env.VITE_API_URL;
const login = () => (window.location.href = `${api}/auth/login`);
const logout = () => (window.location.href = `${api}/auth/logout`);
</script>
