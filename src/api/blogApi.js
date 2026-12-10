import axios from "axios";

const API_URL = "http://localhost:3001/blogs";

export const getBlogs = () => axios.get(API_URL);
export const createBlog = (blogData) => axios.post(API_URL, blogData);
export const updateBlog = (id, blogData) => axios.put(`${API_URL}/${id}`, blogData);
export const deleteBlog = (id) => axios.delete(`${API_URL}/${id}`);
