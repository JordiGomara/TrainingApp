<template>
  <div class="fullscreen flex flex-center column text-center q-pa-md">
    <div class="text-h4">404</div>
    <p class="text-grey-7">{{ $t('errors.notFound') }}</p>
    <q-btn color="primary" :label="$t('errors.home')" to="/" />
  </div>
</template>
