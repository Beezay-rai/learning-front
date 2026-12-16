import { HttpMethod } from "@/common/types/httpmethod";
import { AuditedEntity } from "@/common/types/api";
import {
  GenericKeyValuePair,
  TypeGenericKeyValuePair,
} from "../../common/GenericKeyValuePair";

export interface RestApiBuilderModel extends AuditedEntity {
  name: string;
  url: string;
  method: HttpMethod;
  description?: string;
  /** Returned by the API's GET by id; absent in list responses. */
  params?: GenericKeyValuePair[];
  headers?: TypeGenericKeyValuePair[];
  body?: string;
}

export interface RestApiBuilderRequest {
  name: string;
  url: string;
  description?: string;
  method: HttpMethod;
  params?: GenericKeyValuePair[];
  headers?: TypeGenericKeyValuePair[];
}
