import axiosClient from './axiosClient';

const reviewApi = {
  getByBookId: (bookId, params = {}) =>
    axiosClient.get('/reviews', { params: { bookId, ...params } }),
  create: (data) => axiosClient.post('/reviews', data),
  update: (id, data) => axiosClient.put(`/reviews/${id}`, data),
  delete: (id) => axiosClient.delete(`/reviews/${id}`),
};

export default reviewApi;
