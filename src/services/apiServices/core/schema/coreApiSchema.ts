import * as yup from "yup";

export const coreApiSchema = {
  RestBuilder: {
    Add: yup.object({
      name: yup.string().required("Name is required"),
      url: yup.string().required("URL is required"),
      description: yup.string().optional(),
      method: yup
        .string()
        .oneOf(["GET", "POST", "PUT", "DELETE", "PATCH"], "Invalid HTTP method")
        .required("HTTP method is required"),

      params: yup
        .array()
        .of(
          yup.object({
            key: yup.string().optional(),
            value: yup.string().optional(),
          })
        )
        .optional()
        .nullable(),

      headers: yup
        .array()
        .of(
          yup.object({
            key: yup.string().optional(),
            value: yup.string().optional(),
            type: yup.string().optional(),
          })
        )
        .optional()
        .nullable(),
    }),
  },
  SoapBuilder: {
    Add: yup.object({
      name: yup.string().required("Name is required"),
      description: yup.string().optional(),
      wsdlUrl: yup.string().optional(),
      endpoint: yup.string().required("Endpoint is required"),
      operation: yup.string().optional(),
      soapAction: yup.string().optional(),
      soapVersion: yup
        .string()
        .oneOf(["1.1", "1.2"], "Invalid SOAP version")
        .required("SOAP version is required"),
      envelope: yup.string().required("SOAP envelope is required"),

      headers: yup
        .array()
        .of(
          yup.object({
            key: yup.string().optional(),
            value: yup.string().optional(),
            type: yup.string().optional(),
          })
        )
        .optional()
        .nullable(),
    }),
  },
  ApiUser: {
    Add: yup.object({
      name: yup.string().required("Name is required"),
    }),
    Update: yup.object({
      name: yup.string().required("Name is required"),
    }),
  },
};
