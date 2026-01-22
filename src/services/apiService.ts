import BaseService from "./baseService";
import type { AxiosRequestConfig, AxiosResponse } from "axios";

const ApiService = {
  // GET request helper
  async get<Response = unknown>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<Response>> {
    return BaseService.get(url, config);
  },

  // POST request helper
  async post<Response = unknown, Request = Record<string, unknown>>(
    url: string,
    data?: Request,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<Response>> {
    return BaseService.post(url, data, config);
  },

  // PUT request helper
  async put<Response = unknown, Request = Record<string, unknown>>(
    url: string,
    data?: Request,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<Response>> {
    return BaseService.put(url, data, config);
  },

  // DELETE request helper
  async delete<Response = unknown>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<Response>> {
    return BaseService.delete(url, config);
  },

  // PATCH request helper
  async patch<Response = unknown, Request = Record<string, unknown>>(
    url: string,
    data?: Request,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<Response>> {
    return BaseService.patch(url, data, config);
  },
};

export default ApiService;
