import { XMLParser } from "fast-xml-parser";
import type { SoapVersion } from "@/services/apiServices/core/interface/soapApiBuilderModel";

export interface WsdlOperation {
  name: string;
  soapAction: string;
  /** Root element of the request body (document/literal), or the operation name. */
  requestElement: string;
}

export interface ParsedWsdl {
  endpoint: string;
  targetNamespace: string;
  soapVersion: SoapVersion;
  operations: WsdlOperation[];
}

type XmlNode = Record<string, unknown>;

const WSDL_SOAP11_NS = "http://schemas.xmlsoap.org/wsdl/soap/";
const WSDL_SOAP12_NS = "http://schemas.xmlsoap.org/wsdl/soap12/";

export const SOAP_ENVELOPE_NS: Record<SoapVersion, string> = {
  "1.1": "http://schemas.xmlsoap.org/soap/envelope/",
  "1.2": "http://www.w3.org/2003/05/soap-envelope",
};

const localName = (qname: string) => qname.split(":").pop() ?? "";
const prefixOf = (qname: string) =>
  qname.includes(":") ? qname.split(":")[0] : "";

const attr = (node: XmlNode | undefined, name: string): string =>
  (node?.[`@_${name}`] as string | undefined) ?? "";

/** Child elements of `node` whose local name is `name`, with the prefixed key they were found under. */
function children(node: XmlNode | undefined, name: string) {
  if (!node) return [];
  return Object.entries(node)
    .filter(([key]) => !key.startsWith("@_") && localName(key) === name)
    .flatMap(([key, value]) =>
      (Array.isArray(value) ? value : [value]).map((child) => ({
        key,
        node: (typeof child === "object" && child ? child : {}) as XmlNode,
      })),
    );
}

const child = (node: XmlNode | undefined, name: string) =>
  children(node, name)[0];

/** Parse a WSDL 1.1 document into the endpoint and operations needed to call it. */
export function parseWsdl(xml: string): ParsedWsdl {
  const parsed = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  }).parse(xml) as XmlNode;

  const definitions = child(parsed, "definitions")?.node;
  if (!definitions) throw new Error("Not a WSDL 1.1 document");

  const namespaces: Record<string, string> = {};
  Object.entries(definitions).forEach(([key, value]) => {
    if (key === "@_xmlns") namespaces[""] = String(value);
    else if (key.startsWith("@_xmlns:")) namespaces[key.slice(8)] = String(value);
  });
  const soapVersionOf = (qname: string): SoapVersion | null => {
    const ns = namespaces[prefixOf(qname)];
    if (ns === WSDL_SOAP11_NS) return "1.1";
    if (ns === WSDL_SOAP12_NS) return "1.2";
    return null;
  };

  // Every SOAP port across all services; prefer SOAP 1.1, fall back to 1.2.
  const ports = children(definitions, "service")
    .flatMap((service) => children(service.node, "port"))
    .map(({ node }) => {
      const address = child(node, "address");
      return {
        node,
        endpoint: attr(address?.node, "location"),
        version: address ? soapVersionOf(address.key) : null,
      };
    })
    .filter((p) => p.version !== null);
  const port = ports.find((p) => p.version === "1.1") ?? ports[0];
  if (!port) throw new Error("No SOAP port found in WSDL");

  const bindingName = localName(attr(port.node, "binding"));
  const binding = children(definitions, "binding").find(
    (b) => attr(b.node, "name") === bindingName,
  )?.node;

  const soapActions = new Map<string, string>();
  children(binding, "operation").forEach(({ node }) => {
    // The soap:operation element nested inside wsdl:operation carries soapAction.
    soapActions.set(
      attr(node, "name"),
      attr(child(node, "operation")?.node, "soapAction"),
    );
  });

  const messages = children(definitions, "message").map((m) => m.node);
  const portTypeName = localName(attr(binding, "type"));
  const portType = children(definitions, "portType").find(
    (pt) => attr(pt.node, "name") === portTypeName,
  )?.node;

  const operations: WsdlOperation[] = children(portType, "operation").map(
    ({ node }) => {
      const name = attr(node, "name");
      const inputMessage = localName(attr(child(node, "input")?.node, "message"));
      const message = messages.find((m) => attr(m, "name") === inputMessage);
      const element = children(message, "part")
        .map((part) => localName(attr(part.node, "element")))
        .find(Boolean);
      return {
        name,
        soapAction: soapActions.get(name) ?? "",
        requestElement: element || name,
      };
    },
  );

  return {
    endpoint: port.endpoint,
    targetNamespace: attr(definitions, "targetNamespace"),
    soapVersion: port.version ?? "1.1",
    operations,
  };
}

/** A starter envelope for an operation; the user fills in the body's child elements. */
export function buildEnvelope(
  version: SoapVersion,
  targetNamespace: string,
  requestElement: string,
): string {
  const ns = targetNamespace ? ` xmlns:tns="${targetNamespace}"` : "";
  const element = targetNamespace ? `tns:${requestElement}` : requestElement;
  return `<soap:Envelope xmlns:soap="${SOAP_ENVELOPE_NS[version]}"${ns}>
  <soap:Header/>
  <soap:Body>
    <${element}>
      <!-- request parameters -->
    </${element}>
  </soap:Body>
</soap:Envelope>`;
}

/** Content-Type and SOAPAction headers for the given SOAP version. */
export function soapTransportHeaders(
  version: SoapVersion,
  soapAction: string,
): Record<string, string> {
  if (version === "1.2") {
    return {
      "Content-Type": `application/soap+xml; charset=utf-8${
        soapAction ? `; action="${soapAction}"` : ""
      }`,
    };
  }
  return {
    "Content-Type": "text/xml; charset=utf-8",
    SOAPAction: `"${soapAction}"`,
  };
}
