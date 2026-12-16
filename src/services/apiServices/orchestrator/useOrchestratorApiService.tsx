import {
  useGetApiUsers,
  useGetApiUserById,
  useAddApiUser,
  useUpdateApiUser,
  useDeleteApiUser,
  useGetApiUserKeys,
  useGenerateApiUserKey,
} from "./apiUsers";
import {
  useGetProductInfoList,
  useGetProductInfoById,
  useAddProductInfo,
  useUpdateProductInfo,
  useDeleteProductInfo,
  useRevokeProductInfoKey,
} from "./productInfo";
import {
  useGetProductApiEndpoints,
  useAddProductApiEndpoint,
  useUpdateProductApiEndpoint,
  useDeleteProductApiEndpoint,
  useGetProductApiEndpointById,
  useGetProductApiSpec,
  useUpdateProductApiSpec,
} from "./productEndpoints";
import {
  useGetApiProductVersions,
  useAddApiProductVersion,
  useUpdateApiProductVersion,
  useDeleteApiProductVersion,
} from "./productVersions";
import {
  useGetApiProducts,
  useGetApiProductById,
  useAddApiProduct,
  useUpdateApiProduct,
  useDeleteApiProduct,
} from "./products";

export * from "./types";
export * from "./queryKeys";
export * from "./apiUsers";
export * from "./productInfo";
export * from "./productEndpoints";
export * from "./productVersions";
export * from "./products";

/**
 * Facade kept for existing callers. New code should import the individual hooks
 * directly, e.g. `import { useGetApiProducts } from "./products"`.
 */
export default function useOrchestratorApiService() {
  return {
    useGetApiProducts,
    useGetApiProductById,
    useAddApiProduct,
    useUpdateApiProduct,
    useDeleteApiProduct,
    useGetApiProductVersions,
    useAddApiProductVersion,
    useUpdateApiProductVersion,
    useDeleteApiProductVersion,
    useGetProductApiEndpoints,
    useAddProductApiEndpoint,
    useUpdateProductApiEndpoint,
    useDeleteProductApiEndpoint,
    useGetProductApiEndpointById,
    useGetProductApiSpec,
    useUpdateProductApiSpec,
    useGetProductInfoList,
    useGetProductInfoById,
    useAddProductInfo,
    useUpdateProductInfo,
    useDeleteProductInfo,
    useRevokeProductInfoKey,
    useGetApiUsers,
    useGetApiUserById,
    useAddApiUser,
    useUpdateApiUser,
    useDeleteApiUser,
    useGetApiUserKeys,
    useGenerateApiUserKey,
  };
}
