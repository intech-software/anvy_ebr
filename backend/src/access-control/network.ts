import { BadRequestException } from '@nestjs/common';
import { BlockList, isIP } from 'node:net';
import type { Request } from 'express';

// Canonicalize host bits and IPv6 notation so equivalent networks cannot be duplicated.
export function normalizeNetwork(value: string): string {
  const parts = value.trim().split('/');
  const version = isIP(parts[0]);
  const bits = version === 4 ? 32 : 128;
  const prefix = parts.length === 1 ? bits : Number(parts[1]);
  if (
    !version ||
    parts[0].includes('%') ||
    parts.length > 2 ||
    (parts.length === 2 && !/^\d+$/.test(parts[1])) ||
    prefix < 0 ||
    prefix > bits
  ) {
    throw new BadRequestException('Địa chỉ IPv4, IPv6 hoặc CIDR không hợp lệ');
  }
  let groups: number[];
  if (version === 4) {
    groups = parts[0].split('.').map(Number);
  } else {
    const canonical = new URL(`http://[${parts[0]}]/`).hostname.slice(1, -1);
    const [left, right] = canonical.split('::');
    const head = left ? left.split(':') : [];
    const tail = right ? right.split(':') : [];
    groups = (
      canonical.includes('::')
        ? [
            ...head,
            ...Array<string>(8 - head.length - tail.length).fill('0'),
            ...tail,
          ]
        : head
    ).map((x) => parseInt(x, 16));
  }
  const width = version === 4 ? 8 : 16;
  const address = groups.reduce(
    (acc, group) => (acc << BigInt(width)) | BigInt(group),
    0n,
  );
  const shift = BigInt(bits - prefix);
  let network = (address >> shift) << shift;
  const output: string[] = [];
  const mask = (1n << BigInt(width)) - 1n;
  for (let i = 0; i < bits / width; i++) {
    output.unshift(Number(network & mask).toString(version === 4 ? 10 : 16));
    network >>= BigInt(width);
  }
  const ip =
    version === 4
      ? output.join('.')
      : new URL(`http://[${output.join(':')}]/`).hostname.slice(1, -1);
  return `${ip}/${prefix}`;
}

export function matchesNetwork(ip: string | undefined, ranges: string[]) {
  if (!ip || !isIP(ip) || ip.includes('%')) return false;
  const list = new BlockList();
  for (const range of ranges) {
    const [address, prefix] = normalizeNetwork(range).split('/');
    list.addSubnet(
      address,
      Number(prefix),
      isIP(address) === 4 ? 'ipv4' : 'ipv6',
    );
  }
  return list.check(ip, isIP(ip) === 4 ? 'ipv4' : 'ipv6');
}

export function clientIp(request: Request) {
  let ip = request.socket.remoteAddress;
  const trusted = (process.env.TRUSTED_PROXY_CIDRS ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded !== 'string') return ip;
  const hops = forwarded.split(',').reverse();
  for (const [index, hop] of hops.entries()) {
    // The local Next server is the immediate peer in the default deployment.
    const local = index === 0 && matchesNetwork(ip, ['127.0.0.1', '::1']);
    if (!local && !matchesNetwork(ip, trusted)) break;
    ip = hop.trim();
    if (!isIP(ip)) return undefined;
  }
  return ip;
}
