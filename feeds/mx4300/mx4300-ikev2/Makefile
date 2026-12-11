include $(TOPDIR)/rules.mk

PKG_NAME:=mx4300-ikev2
PKG_VERSION:=1
PKG_RELEASE:=2
PKG_LICENSE:=GPL-2.0-only
PKG_MAINTAINER:=Myles Liu <lyx981mike@gmail.com>
PKG_ARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/mx4300-ikev2
  SECTION:=net
  CATEGORY:=Network
  SUBMENU:=VPN
  TITLE:=IKEv2/IPsec server manager and on-router PKI (strongSwan + XFRM)
  DEPENDS:=+strongswan-swanctl +strongswan-mod-openssl +strongswan-mod-kernel-netlink \
	+strongswan-mod-socket-default +strongswan-mod-pem +strongswan-mod-pkcs1 \
	+strongswan-mod-pkcs8 +strongswan-mod-pkcs12 +strongswan-mod-x509 \
	+strongswan-mod-pubkey +strongswan-mod-constraints +strongswan-mod-revocation \
	+strongswan-mod-random +strongswan-mod-attr +strongswan-mod-updown \
	+xfrm +openssl-util
  PKGARCH:=all
endef

define Package/mx4300-ikev2/description
  Manages a route-based XFRM IKEv2/IPsec VPN server (strongSwan swanctl) with
  on-router ECDSA P-256 PKI, Apple .mobileconfig / PKCS#12 profile export,
  CRL revocation, connection history, and optional NSS Core 1 / EIP-197
  hardware IPsec offload control. Off by default until enabled.
endef

define Package/mx4300-ikev2/conffiles
/etc/config/mx4300-ikev2
endef

define Build/Compile
endef

define Package/mx4300-ikev2/install
	$(INSTALL_DIR) $(1)/usr/sbin $(1)/usr/libexec $(1)/etc/init.d $(1)/etc/config $(1)/etc/hotplug.d/iface
	$(INSTALL_BIN) ./files/mx4300-ikev2 $(1)/usr/sbin/mx4300-ikev2
	$(INSTALL_BIN) ./files/mx4300-ikev2-updown $(1)/usr/libexec/mx4300-ikev2-updown
	$(INSTALL_BIN) ./files/mx4300-ikev2.init $(1)/etc/init.d/mx4300-ikev2
	$(INSTALL_CONF) ./files/mx4300-ikev2.config $(1)/etc/config/mx4300-ikev2
	$(INSTALL_DATA) ./files/mx4300-ikev2.hotplug $(1)/etc/hotplug.d/iface/96-mx4300-ikev2
endef

$(eval $(call BuildPackage,mx4300-ikev2))
