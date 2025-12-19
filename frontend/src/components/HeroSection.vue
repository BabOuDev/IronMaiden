<template>
  <section class="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white py-20">
    <div class="container mx-auto px-4">
      <div class="max-w-4xl mx-auto text-center">
        <h1 class="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Iron Maiden
        </h1>
        <p class="text-2xl md:text-3xl font-semibold mb-4">
          Forging Political Accountability
        </p>
        <p class="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto">
          Track and analyze ministers' maiden speeches to extract their political positions, promises, and topics for accountability.
        </p>

        <div class="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
          <div class="bg-gray-800/50 backdrop-blur-sm p-6 rounded-lg border border-gray-700">
            <div class="text-3xl mb-2">🔍</div>
            <h3 class="font-semibold mb-2">Smart Search</h3>
            <p class="text-sm text-gray-400">Search by name, tags, or natural language</p>
          </div>

          <div class="bg-gray-800/50 backdrop-blur-sm p-6 rounded-lg border border-gray-700">
            <div class="text-3xl mb-2">🤖</div>
            <h3 class="font-semibold mb-2">AI Analysis</h3>
            <p class="text-sm text-gray-400">GPT-powered speech analysis and tagging</p>
          </div>

          <div class="bg-gray-800/50 backdrop-blur-sm p-6 rounded-lg border border-gray-700">
            <div class="text-3xl mb-2">📊</div>
            <h3 class="font-semibold mb-2">Track Promises</h3>
            <p class="text-sm text-gray-400">Monitor commitments and political positions</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: 'HeroSection',
};
</script>
