include $(TOPDIR)/rules.mk

LUCI_TITLE:=IKEv2/IPsec VPN Manager (strongSwan + XFRM + PKI)
LUCI_DEPENDS:=+luci-base +mx4300-ikev2
LUCI_PKGARCH:=all

PKG_LICENSE:=GPL-2.0-only
PKG_MAINTAINER:=Myles Liu <lyx981mike@gmail.com>

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
