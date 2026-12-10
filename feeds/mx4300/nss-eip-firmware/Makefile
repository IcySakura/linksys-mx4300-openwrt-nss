include $(TOPDIR)/rules.mk

PKG_NAME:=nss-eip-firmware
PKG_VERSION:=2.5.7
PKG_RELEASE:=2

EIP_FW_COMMIT:=468ddce589b50ba4088e3fa1c5b9511e820ba212
EIP_FW_URL:=https://raw.githubusercontent.com/qosmio/nss-packages/$(EIP_FW_COMMIT)/firmware/nss-eip-firmware/src

include $(INCLUDE_DIR)/package.mk

define Package/nss-eip-firmware
  SECTION:=firmware
  CATEGORY:=Firmware
  TITLE:=NSS EIP-197 classification engine firmware
  DEPENDS:=@(TARGET_qualcommax_ipq807x||TARGET_qualcommax_ipq60xx)
endef

define Package/nss-eip-firmware/description
  Firmware images (ifpp, ipue, ofpp, opue) for the EIP-197 hardware crypto
  engine driven by NSS Core 1.
endef

define Download/eip197-ifpp
  URL:=$(EIP_FW_URL)
  URL_FILE:=ifpp.bin
  FILE:=nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-ifpp.bin
  HASH:=b54763467619d1b12b8a7f38393e9c000bfc6f6fa1aeedb165127b34ce32dd83
endef
$(eval $(call Download,eip197-ifpp))

define Download/eip197-ipue
  URL:=$(EIP_FW_URL)
  URL_FILE:=ipue.bin
  FILE:=nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-ipue.bin
  HASH:=6123cfd89c83e2fd08b676a7263452a1364212c3d74221f9fcc48084756fcb01
endef
$(eval $(call Download,eip197-ipue))

define Download/eip197-ofpp
  URL:=$(EIP_FW_URL)
  URL_FILE:=ofpp.bin
  FILE:=nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-ofpp.bin
  HASH:=036429af1644fcce6289309060b02eb04579895336f6053b20a1d4a489cc6768
endef
$(eval $(call Download,eip197-ofpp))

define Download/eip197-opue
  URL:=$(EIP_FW_URL)
  URL_FILE:=opue.bin
  FILE:=nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-opue.bin
  HASH:=7841584922e66b8a01e448f3616c091422c6fdedf2d5d6f132d9277c78af7060
endef
$(eval $(call Download,eip197-opue))

define Build/Prepare
	mkdir -p $(PKG_BUILD_DIR)
	$(CP) $(DL_DIR)/nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-ifpp.bin $(PKG_BUILD_DIR)/ifpp.bin
	$(CP) $(DL_DIR)/nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-ipue.bin $(PKG_BUILD_DIR)/ipue.bin
	$(CP) $(DL_DIR)/nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-ofpp.bin $(PKG_BUILD_DIR)/ofpp.bin
	$(CP) $(DL_DIR)/nss-eip197-$(PKG_VERSION)-r$(PKG_RELEASE)-opue.bin $(PKG_BUILD_DIR)/opue.bin
endef

define Build/Compile
endef

define Package/nss-eip-firmware/install
	$(INSTALL_DIR) $(1)/lib/firmware
	$(INSTALL_DATA) $(PKG_BUILD_DIR)/ifpp.bin $(1)/lib/firmware/ifpp.bin
	$(INSTALL_DATA) $(PKG_BUILD_DIR)/ipue.bin $(1)/lib/firmware/ipue.bin
	$(INSTALL_DATA) $(PKG_BUILD_DIR)/ofpp.bin $(1)/lib/firmware/ofpp.bin
	$(INSTALL_DATA) $(PKG_BUILD_DIR)/opue.bin $(1)/lib/firmware/opue.bin
endef

$(eval $(call BuildPackage,nss-eip-firmware))
