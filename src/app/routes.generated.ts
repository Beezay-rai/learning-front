export const routes = {
  "(guest)": {
    "callback": {
      "index": "/callback"
    },
    "login": {
      "index": "/login"
    },
    "signup": {
      "index": "/signup"
    }
  },
  "(protected)": {
    "api-gateway": {
      "cluster": {
        "index": "/api-gateway/cluster/",
        "add": {
          "index": "/api-gateway/cluster/add"
        },
        "edit": {
          "index": "/api-gateway/cluster/edit/"
        }
      },
      "route": {
        "index": "/api-gateway/route/",
        "add": {
          "index": "/api-gateway/route/add"
        },
        "edit": {
          "index": "/api-gateway/route/edit/"
        }
      }
    },
    "configure": {
      "ca-certificate": {
        "index": "/configure/ca-certificate"
      },
      "idsrv": {
        "index": "/configure/idsrv",
        "clients": {
          "add": {
            "index": "/configure/idsrv/clients/add"
          },
          "edit": {
            "index": "/configure/idsrv/clients/edit/"
          }
        },
        "scopes": {
          "add": {
            "index": "/configure/idsrv/scopes/add"
          },
          "edit": {
            "index": "/configure/idsrv/scopes/edit/"
          }
        }
      },
      "ssl-certificate": {
        "index": "/configure/ssl-certificate"
      }
    },
    "dashboard": {
      "index": "/dashboard"
    },
    "diagnose": {
      "index": "/diagnose",
      "network-logs": {
        "index": "/diagnose/network-logs"
      }
    },
    "dll-manager": {
      "index": "/dll-manager"
    },
    "playground": {
      "index": "/playground",
      "api-tester": {
        "index": "/playground/api-tester"
      },
      "code-editor": {
        "index": "/playground/code-editor"
      },
      "csharp-fiddler": {
        "index": "/playground/csharp-fiddler"
      },
      "json-formatter": {
        "index": "/playground/json-formatter"
      },
      "jwt-inspector": {
        "index": "/playground/jwt-inspector"
      }
    },
    "product-management": {
      "api-product": {
        "index": "/product-management/api-product/",
        "add": {
          "index": "/product-management/api-product/add"
        },
        "edit": {
          "index": "/product-management/api-product/edit/"
        },
        "info": {
          "index": "/product-management/api-product/[id]/info",
          "add": {
            "index": "/product-management/api-product/[id]/info/add"
          },
          "edit": {
            "index": "/product-management/api-product/[id]/info/edit/"
          }
        },
        "versions": {
          "index": "/product-management/api-product/[id]/versions/",
          "add": {
            "index": "/product-management/api-product/[id]/versions/add"
          },
          "edit": {
            "index": "/product-management/api-product/[id]/versions/edit"
          },
          "product-endpoints": {
            "index": "/product-management/api-product/[id]/versions/[versionid]/product-endpoints"
          },
          "swagger-doc": {
            "index": "/product-management/api-product/[id]/versions/[versionid]/swagger-doc"
          }
        }
      }
    },
    "proxy": {
      "rest-builder": {
        "index": "/proxy/rest-builder",
        "add": {
          "index": "/proxy/rest-builder/add"
        },
        "edit": {
          "index": "/proxy/rest-builder/edit/"
        }
      },
      "soap-builder": {
        "index": "/proxy/soap-builder",
        "add": {
          "index": "/proxy/soap-builder/add"
        },
        "edit": {
          "index": "/proxy/soap-builder/edit/"
        }
      }
    },
    "sockets": {
      "signalR": {
        "index": "/sockets/signalr"
      },
      "web-socket": {
        "index": "/sockets/web-socket"
      }
    },
    "user-management": {
      "api-user": {
        "index": "/user-management/api-user/",
        "add": {
          "index": "/user-management/api-user/add"
        },
        "edit": {
          "index": "/user-management/api-user/edit/"
        },
        "configure": {
          "index": "/user-management/api-user/configure"
        },
        "keys": {
          "index": "/user-management/api-user/[id]/keys"
        }
      },
      "role": {
        "index": "/user-management/role",
        "add": {
          "index": "/user-management/role/add"
        },
        "edit": {
          "index": "/user-management/role/edit/"
        }
      },
      "user": {
        "index": "/user-management/user",
        "add": {
          "index": "/user-management/user/add"
        },
        "edit": {
          "index": "/user-management/user/edit/"
        }
      }
    },
    "util": {
      "index": "/util"
    },
    "api-designer": {
      "index": "/api-designer",
      "[id]": {
        "designer": {
          "index": "/api-designer/[id]/designer"
        }
      }
    },
    "workflow": {
      "index": "/workflow/",
      "builder": {
        "index": "/workflow/builder"
      },
      "[id]": {
        "builder": {
          "index": "/workflow/[id]/builder"
        },
        "executions": {
          "index": "/workflow/[id]/executions"
        }
      }
    }
  }
};
