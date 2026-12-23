import { AuditedEntity } from "@/common/types/api";
import { TypeGenericKeyValuePair } from "../../common/GenericKeyValuePair";

export type SoapVersion = "1.1" | "1.2";

export interface SoapApiBuilderModel extends AuditedEntity {
  name: string;
  description?: string;
  wsdlUrl?: string;
  /** Service address the envelope is POSTed to. */
  endpoint: string;
  operation?: string;
  soapAction?: string;
  soapVersion: SoapVersion;
  /** Returned by the API's GET by id; may be absent in list responses. */
  envelope?: string;
  headers?: TypeGenericKeyValuePair[];
}

export interface SoapApiBuilderRequest {
  name: string;
  description?: string;
  wsdlUrl?: string;
  endpoint: string;
  operation?: string;
  soapAction?: string;
  soapVersion: SoapVersion;
  envelope: string;
  headers?: TypeGenericKeyValuePair[];
}
