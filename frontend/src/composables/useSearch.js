import { ref } from 'vue';
import { searchApi } from '../services/api';

export function useSearch() {
  const results = ref([]);
  const loading = ref(false);
  const error = ref(null);

  const searchByTags = async (tags) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await searchApi.byTags(tags);
      results.value = response.data;
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  };

  const searchByName = async (name) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await searchApi.byName(name);
      results.value = response.data;
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  };

  const semanticSearch = async (query) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await searchApi.semantic(query);
      results.value = response.data;
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  };

  const clearResults = () => {
    results.value = [];
    error.value = null;
  };

  return {
    results,
    loading,
    error,
    searchByTags,
    searchByName,
    semanticSearch,
    clearResults,
  };
}
